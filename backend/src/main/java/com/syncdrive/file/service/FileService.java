
package com.syncdrive.file.service;
import com.syncdrive.file.repository.FileVersionRepository;

import com.syncdrive.auth.entity.User;
import com.syncdrive.auth.repository.UserRepository;
import com.syncdrive.file.entity.FileMetadata;
import com.syncdrive.file.repository.FileMetadataRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import com.syncdrive.file.entity.FileVersion;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FileService {

    private final LocalFileStorageService storageService;
    private final FileVersionRepository fileVersionRepository;
    private final FileMetadataRepository fileRepository;
    private final UserRepository userRepository;

    public FileMetadata upload(UUID userId, MultipartFile file)
            throws IOException {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new EntityNotFoundException("User not found"));

        String storedName = storageService.store(file);

        try {
            FileMetadata metadata = FileMetadata.builder()
                    .user(user)
                    .fileName(file.getOriginalFilename())
                    .filePath(storedName)
                    .s3Key(storedName)
                    .contentType(file.getContentType())
                    .fileSize(file.getSize())
                    .deleted(false)
                    .build();

            return fileRepository.save(metadata);

        } catch (RuntimeException e) {
            storageService.delete(storedName);
            throw e;
        }
    }
    public List<FileMetadata> getUserFiles(UUID userId) {
    return fileRepository.findByUserIdAndDeletedFalse(userId);
}
public org.springframework.core.io.Resource download(UUID userId, UUID fileId)
        throws IOException {

    User user = userRepository.findById(userId)
            .orElseThrow(() ->
                    new EntityNotFoundException("User not found"));

    FileMetadata metadata = fileRepository.findByIdAndUser(fileId, user)
            .filter(file -> !file.getDeleted())
            .orElseThrow(() ->
                    new EntityNotFoundException("File not found"));

    return storageService.load(metadata.getFilePath());
}


    public void deleteFile(UUID userId, UUID fileId) {

    User user = userRepository.findById(userId)
            .orElseThrow(() ->
                    new EntityNotFoundException("User not found"));

    FileMetadata metadata = fileRepository.findByIdAndUser(fileId, user)
            .filter(file -> !Boolean.TRUE.equals(file.getDeleted()))
            .orElseThrow(() ->
                    new EntityNotFoundException("File not found"));

    metadata.setDeleted(true);
    fileRepository.save(metadata);
}

public void restoreFile(UUID userId, UUID fileId) {

    User user = userRepository.findById(userId)
            .orElseThrow(() ->
                    new EntityNotFoundException("User not found"));

    FileMetadata metadata = fileRepository.findByIdAndUser(fileId, user)
            .filter(file -> Boolean.TRUE.equals(file.getDeleted()))
            .orElseThrow(() ->
                    new EntityNotFoundException("Deleted file not found"));

    metadata.setDeleted(false);
    fileRepository.save(metadata);
}
public FileVersion uploadNewVersion(
        UUID userId,
        UUID fileId,
        MultipartFile newFile) throws IOException {

    User user = userRepository.findById(userId)
            .orElseThrow(() ->
                    new EntityNotFoundException("User not found"));

    FileMetadata metadata = fileRepository.findByIdAndUser(fileId, user)
            .filter(file -> !Boolean.TRUE.equals(file.getDeleted()))
            .orElseThrow(() ->
                    new EntityNotFoundException("File not found"));

    int existingVersions = fileVersionRepository.countByFileId(fileId);

    if (existingVersions == 0) {
        FileVersion oldVersion = FileVersion.builder()
                .file(metadata)
                .versionNumber(1)
                .s3Key(metadata.getFilePath())
                .fileSize(metadata.getFileSize())
                .build();

        fileVersionRepository.save(oldVersion);
    }

    String storedName = storageService.store(newFile);

    int nextVersion = existingVersions == 0
            ? 2
            : existingVersions + 1;

    FileVersion newVersion = FileVersion.builder()
            .file(metadata)
            .versionNumber(nextVersion)
            .s3Key(storedName)
            .fileSize(newFile.getSize())
            .build();

    fileVersionRepository.save(newVersion);

    metadata.setFilePath(storedName);
    metadata.setS3Key(storedName);
    metadata.setFileSize(newFile.getSize());
    metadata.setContentType(newFile.getContentType());

    fileRepository.save(metadata);

    return newVersion;
}



}
