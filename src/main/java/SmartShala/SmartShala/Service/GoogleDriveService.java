package SmartShala.SmartShala.Service;

import SmartShala.SmartShala.Entities.Photo;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;


public class GoogleDriveService {

    public static void saveImagesToGoogleDrive(MultipartFile[] images, String className,
                                               String subjectName, String testName,
                                               int studentId) throws IOException {
        LocalStorageService.saveImages(images, className, subjectName, testName, studentId);
    }

    public static String createClassFolder(String className) throws IOException {
        LocalStorageService.createClassFolder(className);
        return LocalStorageService.describePath(className);
    }

    public static String createSubjectFolder(String className, String subjectName) throws IOException {
        LocalStorageService.createClassFolder(className);
        LocalStorageService.createSubjectFolder(className, subjectName);
        return LocalStorageService.describePath(className, subjectName);
    }

    public static String createTestFolderSafe(String className, String subjectName,
                                              String testName) throws IOException {
        LocalStorageService.createClassFolder(className);
        LocalStorageService.createSubjectFolder(className, subjectName);
        LocalStorageService.createTestFolder(className, subjectName, testName);
        return LocalStorageService.describePath(className, subjectName, testName);
    }

    public static List<Photo> get(String className, String subjectName,
                                  String testName, int studentId) throws IOException {
        return LocalStorageService.getImages(className, subjectName, testName, studentId);
    }
}
