package com.notenode.backend.controller;

import org.springframework.core.io.InputStreamResource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import com.notenode.backend.service.MinioService;

import java.io.InputStream;
import java.net.URLConnection;
import java.io.InputStream;
import java.util.Map;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.nio.file.Files;
import java.nio.file.Path;

import com.notenode.backend.config.MinioConfig;

@RestController
@RequestMapping("/minio")
public class MinioController {
    private final MinioService minioService;
    private final MinioConfig minioConfig;


    public static  String sha256(InputStream input) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] buffer = new byte[8192];
        int bytesRead;
        while ((bytesRead = input.read(buffer)) != -1) {
            digest.update(buffer, 0, bytesRead);
        }
        return HexFormat.of().formatHex(digest.digest());
    }


    public MinioController(MinioService minioService, MinioConfig minioConfig) {
        this.minioService = minioService;
        this.minioConfig = minioConfig;
    }

    
    @PostMapping("/upload")
    public ResponseEntity<?> upload(@RequestParam("file") MultipartFile file) {
        try {

            if (file.isEmpty() || file.getSize() == 0) {
                return ResponseEntity.badRequest().body(Map.of("error", "Empty file"));
            }

            String hash = sha256(file.getInputStream());
            
            // Check if file already exists
            boolean exists = minioService.fileExists(minioConfig.getBucketName(), hash, false);
            if (!exists) {
                minioService.uploadFile(
                    minioConfig.getBucketName(),
                    hash,
                    file.getInputStream(),
                    file.getContentType()
                );
            }

            return ResponseEntity.ok(Map.of(
                "id", hash,
                "originalName", file.getOriginalFilename(),
                "size", file.getSize(),
                "contentType", file.getContentType(),
                "uploaded", !exists
            ));
        } catch (Exception e) {           
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
  }



   
    @GetMapping("/download/{fileId}")
    public ResponseEntity<Resource> download(@PathVariable String fileId) {
        try {
            InputStream stream = minioService.downloadFile(minioConfig.getBucketName(), fileId);
            InputStreamResource resource = new InputStreamResource(stream);

            String contentType = URLConnection.guessContentTypeFromStream(stream);
            if (contentType == null) {
                contentType = "application/octet-stream";
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + fileId + "\"")
                    .body(resource);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }



    @GetMapping("/exists/{fileName}")
    public ResponseEntity<Boolean> checkFileExists(@PathVariable String fileName,
                                                   @RequestParam(value = "strict", defaultValue = "false") boolean strictMode) {
        boolean exists = minioService.fileExists(minioConfig.getBucketName(), fileName, strictMode);
        return ResponseEntity.ok(exists);
    }
}
