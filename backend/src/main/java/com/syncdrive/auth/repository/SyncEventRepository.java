package com.syncdrive.sync.repository;

import com.syncdrive.sync.entity.SyncEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SyncEventRepository
        extends JpaRepository<SyncEvent, UUID> {

    List<SyncEvent> findByUserIdOrderByCreatedAtDesc(UUID userId);

    List<SyncEvent> findByDeviceId(UUID deviceId);

    List<SyncEvent> findByFileId(UUID fileId);
}