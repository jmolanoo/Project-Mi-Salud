import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { documentService } from '../../services/documentService';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export function PdfThumbnail({ documentId }: { documentId: number }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;
    let objectUrl: string | null = null;

    async function loadPreview() {
      try {
        setLoading(true);
        setFailed(false);
        setImageUrl(null);

        const blob = await documentService.fetchDocumentBlob(documentId);
        if (cancelled) return;

        if (blob.type.startsWith('image/')) {
          objectUrl = URL.createObjectURL(blob);
          setImageUrl(objectUrl);
          setLoading(false);
          return;
        }

        const buffer = await blob.arrayBuffer();
        if (cancelled) return;

        const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
        const page = await pdf.getPage(1);
        if (cancelled || !containerRef.current) return;

        const viewport = page.getViewport({ scale: 1 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.height = viewport.height;
        canvas.width = viewport.width;
        canvas.style.position = 'absolute';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.objectFit = 'cover';

        containerRef.current.innerHTML = '';
        containerRef.current.appendChild(canvas);

        renderTask = page.render({ canvasContext: context, viewport });
        await renderTask.promise;
        if (!cancelled) setLoading(false);
      } catch {
        if (!cancelled) {
          setFailed(true);
          setLoading(false);
        }
      }
    }

    void loadPreview();

    return () => {
      cancelled = true;
      renderTask?.cancel();
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [documentId]);

  if (imageUrl) {
    return (
      <div className="pdf-preview-box">
        <img
          src={imageUrl}
          alt="Document preview"
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="pdf-preview-box d-flex align-items-center justify-content-center">
      {failed ? (
        <i className="bi bi-file-earmark-pdf text-danger" style={{ fontSize: '3rem' }} />
      ) : (
        loading && <div className="spinner-border spinner-border-sm text-secondary" role="status" />
      )}
    </div>
  );
}
