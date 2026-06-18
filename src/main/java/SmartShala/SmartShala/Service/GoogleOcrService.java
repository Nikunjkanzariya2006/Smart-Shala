package SmartShala.SmartShala.Service;

import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@Component
public class GoogleOcrService {

    public static Map<String, String> detectDocumentText(List<byte[]> imageByteArrays) throws IOException {
        return TesseractOcrService.detectDocumentText(imageByteArrays);
    }

    public static Map<String, String> detectDocumentRawText(List<byte[]> imageByteArrays) throws IOException {
        return TesseractOcrService.detectDocumentRawText(imageByteArrays);
    }

    public static int findMatchingFace(byte[] targetImage, List<byte[]> imageList) {
        throw new UnsupportedOperationException(
                "Face matching is disabled in the local-only build."
        );
    }
}
