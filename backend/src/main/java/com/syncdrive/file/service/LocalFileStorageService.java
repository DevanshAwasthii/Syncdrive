
package com.syncdrive.file.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.UUID;

@Service
public class LocalFileStorageService {

    private final Path storagePath;

    public LocalFileStorageService(
            @Value("${storage.local.base-path}") String basePath) {
        this.storagePath = Paths.get(basePath)
                .toAbsolutePath()
                .normalize();

        try {
            Files.createDirectories(storagePath);
        } catch (IOException e) {
            throw new RuntimeException("Could not initialize file storage", e);
        }
    }

    public String store(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Cannot store an empty file");
        }

        String extension = "";

        String originalName = file.getOriginalFilename();
        if (originalName != null && originalName.contains(".")) {
            extension = originalName.substring(
                    originalName.lastIndexOf("."));
        }

        String storedName = UUID.randomUUID() + extension;

        Path destination = storagePath.resolve(storedName).normalize();

        if (!destination.startsWith(storagePath)) {
            throw new SecurityException("Invalid file path");
        }

        Files.copy(file.getInputStream(), destination,
                StandardCopyOption.REPLACE_EXISTING);

        return storedName;
    }

    public Resource load(String storedName) throws IOException {
        Path filePath = storagePath.resolve(storedName).normalize();

        if (!filePath.startsWith(storagePath)) {
            throw new SecurityException("Invalid file path");
        }

        Resource resource = new UrlResource(filePath.toUri());

        if (!resource.exists() || !resource.isReadable()) {
            throw new NoSuchFileException(storedName);
        }

        return resource;
    }

    public void delete(String storedName) throws IOException {
        Path filePath = storagePath.resolve(storedName).normalize();

        if (!filePath.startsWith(storagePath)) {
            throw new SecurityException("Invalid file path");
        }

        Files.deleteIfExists(filePath);
    }
}
