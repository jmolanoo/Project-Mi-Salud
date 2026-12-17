package co.usco.misalud.dto.response;

import java.util.List;

public record PageResponse<T>(
    List<T> content,
    int currentPage,
    int totalPages,
    long totalElements,
    int pageSize
) {
}
