<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/hero-brand-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/hero-brand-light.png">
    <img src="./docs/assets/hero-brand-light.png" alt="Mi Salud — Portal Clínico Integral" width="100%">
  </picture>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18_%2B_TypeScript-182a30?style=for-the-badge&logo=react&logoColor=5eb08b" alt="React 18 TypeScript"/>
  <img src="https://img.shields.io/badge/Spring_Boot-3.3.5-2a9d8f?style=for-the-badge&logo=springboot&logoColor=ffffff" alt="Spring Boot 3.3.5"/>
  <img src="https://img.shields.io/badge/Java-17-182a30?style=for-the-badge&logo=openjdk&logoColor=5eb08b" alt="Java 17"/>
  <img src="https://img.shields.io/badge/MySQL-8.4-2a9d8f?style=for-the-badge&logo=mysql&logoColor=ffffff" alt="MySQL 8.4"/>
  <img src="https://img.shields.io/badge/Docker-Compose-182a30?style=for-the-badge&logo=docker&logoColor=5eb08b" alt="Docker"/>
  <img src="https://img.shields.io/badge/Estándar-HL7_FHIR_%2B_PDF-2a9d8f?style=for-the-badge" alt="HL7 FHIR"/>
  <a href="https://github.com/jmolanoo/Project-Mi-Salud/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/jmolanoo/Project-Mi-Salud/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI" alt="CI Status"/></a>
  <a href="https://github.com/jmolanoo/Project-Mi-Salud/actions/workflows/ci.yml"><img src="https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/jmolanoo/Project-Mi-Salud/badges/coverage.json&style=for-the-badge" alt="Cobertura"/></a>
</p>

<p align="center">
  <strong>Mi Salud</strong> es un portal clínico integral diseñado para digitalizar toda la operación médica de principio a fin: <strong>4 portales especializados por rol</strong> (Paciente, Personal de Soporte, Médico y Administrador), agendamiento inteligente presencial o por telemedicina, <strong>historia clínica electrónica SOAP</strong>, autorizaciones médicas con control <strong>SLA</strong>, recepción check-in y exportación en <strong>PDF oficial</strong> y <strong>HL7 FHIR</strong>.
</p>

---

## Demo en Acción

<p align="center">
  <img src="./docs/assets/demo-principal.gif" alt="Recorrido completo de Mi Salud en vivo" width="100%">
</p>

<p align="center">
  <a href="./docs/demo-principal-mi-salud.mp4"><strong>▶ Ver recorrido completo en HD (MP4 · 45 s)</strong></a>
  <br>
  <sub>Landing page interactiva · Inicio de sesión · Próxima cita y modal de detalle · Agendamiento por especialidad · Órdenes y autorizaciones · Resultados clínicos · Mensajería segura</sub>
</p>

---

## Funcionalidades Insignia

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>📅 Agendamiento Inteligente &amp; Telemedicina</h3>
      <ul>
        <li><strong>Wizard paso a paso:</strong> selección por especialidad, sede clínica o modalidad <strong>Presencial / Telemedicina</strong>.</li>
        <li><strong>Horarios en tiempo real:</strong> chips por fecha disponible, filtros de franja horaria, lista de espera prioritaria y descarga <code>.ics</code>.</li>
        <li><strong>Control administrativo:</strong> bloqueos de agenda médica con flujo de aprobación y reprogramación directa para el paciente.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🩺 Historia Clínica SOAP &amp; Estándar HL7 FHIR</h3>
      <ul>
        <li><strong>Atención clínica estructurada:</strong> signos vitales con cálculo automático de <strong>IMC</strong>, evolución <strong>SOAP</strong>, códigos <strong>CIE-10</strong> y procedimientos <strong>CUPS</strong>.</li>
        <li><strong>Seguridad clínica:</strong> alertas automáticas de alergias e interacciones, guardado automático de borrador y cierre inmutable con <em>Addendum</em>.</li>
        <li><strong>Documentos oficiales:</strong> generación de PDF clínico (orden médica, resumen post-consulta AVS y certificado) más exportación <strong>HL7 FHIR JSON</strong>.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🛡️ Recepción Check-In &amp; Autorizaciones SLA</h3>
      <ul>
        <li><strong>Recepción del día:</strong> registro de llegada a sala de espera (<strong>Check-In</strong>), marcación de inasistencia y alertas destacadas para el médico en consulta.</li>
        <li><strong>Cola SLA de órdenes:</strong> autorización o rechazo con trazabilidad completa, seguimiento de medicamentos a domicilio y confirmación de entrega.</li>
        <li><strong>Tarjetas compactas y detalle completo:</strong> consulta inmediata de prescripciones, resultados clasificados y perfil clínico del paciente.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>📊 Analítica Ejecutiva, Seguridad &amp; Multi-Idioma</h3>
      <ul>
        <li><strong>Panel administrativo:</strong> KPIs en tiempo real, cumplimiento y distribución de citas, ocupación de agendas médicas y gestión de sedes y especialidades.</li>
        <li><strong>Seguridad de grado clínico:</strong> autenticación JWT + cookies HttpOnly <em>refresh token</em>, alerta por inactividad, OTP y registro de <strong>Auditoría Inmutable</strong>.</li>
        <li><strong>Comunicación y accesibilidad:</strong> mensajería segura por hilos clínicos, acceso familiar delegado y soporte completo en <strong>ES / EN / PT</strong>.</li>
      </ul>
    </td>
  </tr>
</table>

---

## Galería Visual por Rol

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="./docs/assets/demo-paciente.gif" alt="Portal de Paciente en Mi Salud" width="100%">
      <br>
      <sub><strong>Portal de Paciente</strong> — Próxima cita, agendamiento, órdenes compactas, resultados y mensajería (<a href="./docs/demo-principal-mi-salud.mp4">Ver MP4 HD</a>).</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="./docs/assets/demo-soporte.gif" alt="Portal de Personal de Soporte en Mi Salud" width="100%">
      <br>
      <sub><strong>Personal de Soporte</strong> — Dashboard SLA, recepción Check-In, perfil del paciente y gestión de autorizaciones (<a href="./docs/demo-soporte-mi-salud.mp4">Ver MP4 HD</a>).</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="./docs/assets/demo-medico.gif" alt="Portal Médico en Mi Salud" width="100%">
      <br>
      <sub><strong>Personal Médico</strong> — Sala de espera en tiempo real, historia clínica SOAP, prescripciones y calendario clínico (<a href="./docs/demo-medico-mi-salud.mp4">Ver MP4 HD</a>).</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="./docs/assets/demo-admin.gif" alt="Portal Administrativo en Mi Salud" width="100%">
      <br>
      <sub><strong>Administrador</strong> — KPIs ejecutivos, catálogo de sedes/especialidades, bloqueos de agenda y auditoría inmutable (<a href="./docs/demo-admin-mi-salud.mp4">Ver MP4 HD</a>).</sub>
    </td>
  </tr>
</table>

---

## Tecnologías Principales

| Capa | Stack |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, React Router, Bootstrap 5, UI multi-idioma (`ES` / `EN` / `PT`) |
| **Backend** | Java 17, Spring Boot 3.3.5, Spring Security (JWT + Refresh Cookies), Spring Data JPA |
| **Base de Datos** | MySQL 8.4 con datos clínicos semilla automáticos (`DataInitializerService`) |
| **Documentos & Estándares** | OpenPDF / PDFBox (órdenes, AVS y certificados), exportación HL7 FHIR R4 JSON |
| **Despliegue** | Docker Compose (`frontend` Nginx 1.27, `backend` API REST `/api/v1`, `mysql` 8.4) |

---

## Pruebas y Cobertura

La plataforma cuenta con **35 pruebas automatizadas** en el backend ejecutadas en cada `push` con **GitHub Actions** sobre perfil `test` (H2 en modo MySQL) y reporte de cobertura generado por **JaCoCo**:

| Capa | Cantidad | Herramientas y alcance |
| :--- | :--- | :--- |
| **Backend (Clínico & RBAC)** | **35 pruebas** (`12` archivos) | `JUnit 5` + `Spring Boot Test` + `Spring Security Test` (4 portales RBAC, agendamiento, telemedicina, SOAP, autorizaciones SLA, PDF y HL7 FHIR) |
| **Cobertura & Frontend** | Reporte `JaCoCo` + `tsc` + `Vite` | Cobertura de líneas en `backend/target/site/jacoco/index.html` y verificación estricta de tipos TypeScript (`tsc --noEmit`) + build en cada `push` |

```bash
# Ejecutar las 35 pruebas JUnit y generar el reporte HTML de JaCoCo
cd backend
./mvnw test

# Verificar tipado TypeScript y build de producción del frontend
cd frontend
npm install && npm run build
```

---

## Arranque Rápido con Docker

Levanta toda la plataforma (portal web, API REST y base de datos clínica con datos semilla listos para probar) en 3 comandos:

```bash
git clone https://github.com/jmolanoo/Project-Mi-Salud.git
cd Project-Mi-Salud
cp .env.example .env
docker compose up --build
```

Una vez iniciados los contenedores, abre en tu navegador:

- **Aplicación Web (Landing y 4 Portales):** http://localhost:3000
- **API REST Backend:** http://localhost:8080/api/v1

### Cuentas de Prueba Precargadas

Todas las cuentas de demostración utilizan tipo de documento **Cédula de ciudadanía (`cc`)** y contraseña **`1234`**:

| Rol | Usuario | Documento (`cc`) | Contraseña |
| :--- | :--- | :--- | :--- |
| **Paciente** | Jairo Molano | `0000` | `1234` |
| **Paciente** | Carlos Perez / Ana Gomez | `1234567890` / `2345678901` | `1234` |
| **Personal de Soporte** | Maria Lopez | `4567890123` | `1234` |
| **Médico General** | Jorge Ramirez | `5678901234` | `1234` |
| **Administrador** | Luis Martinez | `3456789012` | `1234` |

<details>
<summary><strong>Configuración opcional (.env) y ejecución local sin Docker</strong></summary>

<br>

#### 1. Variables de entorno (`.env`)
El archivo `.env.example` incluye valores listos para desarrollo local (`.env` está excluido de Git):
- **Base de datos:** `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD`.
- **Seguridad y CORS:** `JWT_SECRET`, `JWT_EXPIRATION_MS`, `CORS_ALLOWED_ORIGINS`.
- **Correo OTP (opcional):** si `MAIL_USERNAME` y `MAIL_PASSWORD` quedan vacíos, la plataforma muestra el código de verificación en modo local para pruebas inmediatas.

#### 2. Ejecución local sin Docker
1. **MySQL 8:** asegúrate de tener una base de datos llamada `mi_salud` disponible en `127.0.0.1:3306`.
2. **Backend Spring Boot:**
   ```bash
   ./backend/mvnw -f backend/pom.xml spring-boot:run
   ```
3. **Frontend React + Vite:**
   ```bash
   npm --prefix frontend install
   npm --prefix frontend run dev
   ```

</details>
