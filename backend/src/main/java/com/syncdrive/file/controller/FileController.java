
package com.syncdrive.file.controller;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ContentDisposition;
import java.nio.charset.StandardCharsets;
import org.springframework.http.ResponseEntity;

import com.syncdrive.common.dto.ApiResponse;
import com.syncdrive.file.entity.FileMetadata;
import com.syncdrive.file.service.FileService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.parameters.RequestBody;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestPart;
@RestController
@RequestMapping("/files")
@RequiredArgsConstructor
public class FileController {

    private final FileService fileService;

    @PostMapping("/upload")
    public ApiResponse<Map<String, Object>> uploadFile(
            @RequestParam("file") MultipartFile file,
            Authentication authentication) throws IOException {

        UUID userId = UUID.fromString(
                authentication.getPrincipal().toString()
        );

        FileMetadata metadata = fileService.upload(userId, file);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("id", metadata.getId());
        response.put("fileName", metadata.getFileName());
        response.put("fileSize", metadata.getFileSize());
        response.put("contentType", metadata.getContentType());
        response.put("createdAt", metadata.getCreatedAt());

        return ApiResponse.success(response);
    }
    @GetMapping
public ResponseEntity<ApiResponse<?>> getUserFiles(Authentication authentication) {
    UUID userId = UUID.fromString(authentication.getPrincipal().toString());

    List<FileMetadata> files = fileService.getUserFiles(userId);

    List<Map<String, Object>> response = files.stream()
            .map(file -> {
                Map<String, Object> item = new HashMap<>();
                item.put("id", file.getId());
                item.put("fileName", file.getFileName());
                item.put("fileSize", file.getFileSize());
                item.put("contentType", file.getContentType());
                item.put("createdAt", file.getCreatedAt());
                return item;
            })
            .toList();

    return ResponseEntity.ok(ApiResponse.success(response));
}
    @GetMapping("/download/{fileId}")
public ResponseEntity<Resource> downloadFile(
        @PathVariable UUID fileId,
        Authentication authentication) throws IOException {

    UUID userId = UUID.fromString(
            authentication.getPrincipal().toString()
    );

    FileMetadata metadata = fileService.getUserFiles(userId)
            .stream()
            .filter(file -> file.getId().equals(fileId))
            .findFirst()
            .orElseThrow(() ->
                    new jakarta.persistence.EntityNotFoundException("File not found"));

    Resource resource = fileService.download(userId, fileId);

    String contentType = metadata.getContentType() != null
            ? metadata.getContentType()
            : MediaType.APPLICATION_OCTET_STREAM_VALUE;

    return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(contentType))
            .header(HttpHeaders.CONTENT_DISPOSITION,
                    ContentDisposition.attachment()
                            .filename(metadata.getFileName(), StandardCharsets.UTF_8)
                            .build().toString())
            .body(resource);
}


@DeleteMapping("/{fileId}")
public ResponseEntity<ApiResponse<Void>> deleteFile(
        @PathVariable UUID fileId,
        Authentication authentication) {

    UUID userId = UUID.fromString(
            authentication.getPrincipal().toString()
    );

    fileService.deleteFile(userId, fileId);

    return ResponseEntity.ok(
            ApiResponse.success(null)
    );
}
@PutMapping("/restore/{fileId}")
public ResponseEntity<ApiResponse<Void>> restoreFile(
        @PathVariable UUID fileId,
        Authentication authentication) {

    UUID userId = UUID.fromString(
            authentication.getPrincipal().toString()
    );

    fileService.restoreFile(userId, fileId);

    return ResponseEntity.ok(
            ApiResponse.success(null)
    );
}


@PostMapping(
    value = "/{fileId}/versions",
    consumes = MediaType.MULTIPART_FORM_DATA_VALUE
)
public ResponseEntity<ApiResponse<Map<String, Object>>> uploadNewVersion(
        @PathVariable UUID fileId,
        @RequestParam("file") MultipartFile file,
        Authentication authentication) throws IOException {

    UUID userId = UUID.fromString(
            authentication.getPrincipal().toString()
    );

    var version = fileService.uploadNewVersion(userId, fileId, file);

    Map<String, Object> response = new LinkedHashMap<>();
    response.put("versionId", version.getId());
    response.put("versionNumber", version.getVersionNumber());
    response.put("fileSize", version.getFileSize());
    response.put("createdAt", version.getCreatedAt());

    return ResponseEntity.ok(ApiResponse.success(response));
}



}
