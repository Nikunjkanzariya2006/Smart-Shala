package SmartShala.SmartShala.Service;

import SmartShala.SmartShala.Entities.Photo;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;


@Service
public class LocalStorageService {

    private static final String DEFAULT_STORAGE_ROOT = "C:/SmartShalaStorage";
    private static volatile String storageRoot = DEFAULT_STORAGE_ROOT;

    @Value("${storage.root:C:/SmartShalaStorage}")
    public void setStorageRoot(String root) {
        if (root != null && !root.isBlank()) {
            storageRoot = root.trim();
        }
    }

    private static Path basePath() {
        String configuredRoot = storageRoot;
        if (configuredRoot == null || configuredRoot.isBlank()) {
            configuredRoot = DEFAULT_STORAGE_ROOT;
        }
        return Paths.get(configuredRoot, "SmartShala");
    }

    public static Path getFolderPath(String... parts) {
        Path current = basePath();
        for (String part : parts) {
            current = current.resolve(sanitize(part));
        }
        return current;
    }

    public static String describePath(String... parts) {
        return getFolderPath(parts).toString();
    }

    private static String sanitize(String name) {
        if (name == null) return "unknown";
        return name.trim().replaceAll("[\\\\/:*?\"<>|]", "_");
    }

    private static void ensureDir(Path dir) throws IOException {
        if (!Files.exists(dir)) {
            Files.createDirectories(dir);
            System.out.println("Created directory: " + dir);
        }
    }

    public static void createClassFolder(String className) throws IOException {
        ensureDir(getFolderPath(className));
    }

    public static void createSubjectFolder(String className, String subjectName) throws IOException {
        ensureDir(getFolderPath(className, subjectName));
    }

    public static void createTestFolder(String className, String subjectName, String testName) throws IOException {
        ensureDir(getFolderPath(className, subjectName, testName));
    }

    public static void saveImages(MultipartFile[] images, String className,
                                  String subjectName, String testName,
                                  int studentId) throws IOException {
        if (images == null || images.length == 0) {
            System.out.println("saveImages: no images provided, skipping.");
            return;
        }

        Path studentDir = getFolderPath(className, subjectName, testName, String.valueOf(studentId));
        ensureDir(studentDir);

        int pageNumber = 1;
        for (MultipartFile image : images) {
            if (image == null || image.isEmpty()) {
                continue;
            }

            String originalName = image.getOriginalFilename();
            String baseName = "page_" + String.format("%03d", pageNumber);
            String extension = ".jpg";

            if (originalName != null && !originalName.isBlank()) {
                String cleanedName = sanitize(originalName);
                int dotIndex = cleanedName.lastIndexOf('.');
                if (dotIndex >= 0) {
                    baseName = baseName + "_" + cleanedName.substring(0, dotIndex);
                    extension = cleanedName.substring(dotIndex);
                } else {
                    baseName = baseName + "_" + cleanedName;
                }
            }

            Path targetPath = studentDir.resolve(baseName + extension);
            if (Files.exists(targetPath)) {
                targetPath = studentDir.resolve(baseName + "_" + System.currentTimeMillis() + extension);
            }

            Files.copy(image.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
            System.out.println("Saved image: " + targetPath);
            pageNumber++;
        }

        System.out.println("All images saved locally: " + studentDir);
    }

    public static List<Photo> getImages(String className, String subjectName,
                                        String testName, int studentId) throws IOException {
        Path studentDir = getFolderPath(className, subjectName, testName, String.valueOf(studentId));
        List<Photo> photos = new ArrayList<>();

        if (!Files.exists(studentDir)) {
            System.out.println("Student image folder not found: " + studentDir);
            return photos;
        }

        try (var stream = Files.list(studentDir)) {
            stream
                    .filter(path -> {
                        String name = path.getFileName().toString().toLowerCase();
                        return name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".png");
                    })
                    .sorted(Comparator.comparing(path -> path.getFileName().toString().toLowerCase()))
                    .forEach(filePath -> {
                        try {
                            byte[] bytes = Files.readAllBytes(filePath);
                            String fileName = filePath.getFileName().toString().toLowerCase();
                            String mimeType = fileName.endsWith(".png") ? "image/png" : "image/jpeg";

                            Photo photo = new Photo();
                            photo.setFileType(mimeType);
                            photo.setBase64EncodedString(Base64.getEncoder().encodeToString(bytes));
                            photos.add(photo);
                        } catch (IOException e) {
                            System.err.println("Could not read image file: " + filePath + " - " + e.getMessage());
                        }
                    });
        }

        System.out.println("Loaded " + photos.size() + " images from: " + studentDir);
        return photos;
    }

    public static List<byte[]> getImageBytes(String className, String subjectName,
                                             String testName, int studentId) throws IOException {
        Path studentDir = getFolderPath(className, subjectName, testName, String.valueOf(studentId));
        List<byte[]> bytesList = new ArrayList<>();

        if (!Files.exists(studentDir)) return bytesList;

        try (var stream = Files.list(studentDir)) {
            stream
                    .filter(path -> {
                        String name = path.getFileName().toString().toLowerCase();
                        return name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".png");
                    })
                    .sorted(Comparator.comparing(path -> path.getFileName().toString().toLowerCase()))
                    .forEach(filePath -> {
                        try {
                            bytesList.add(Files.readAllBytes(filePath));
                        } catch (IOException e) {
                            System.err.println("Could not read image bytes: " + filePath + " - " + e.getMessage());
                        }
                    });
        }

        return bytesList;
    }
}
