package SmartShala.SmartShala.Service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.imageio.ImageIO;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.awt.image.WritableRaster;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class TesseractOcrService {

    private static String tesseractCommand = "tesseract";
    private static String tesseractLanguage = "eng";
    private static int pageSegmentationMode = 6;
    private static int engineMode = 1;
    private static Path tempRoot = Paths.get(System.getProperty("java.io.tmpdir"), "smartshala-ocr");

    @Value("${ocr.tesseract.command:tesseract}")
    public void setTesseractCommand(String command) {
        if (command != null && !command.isBlank()) {
            tesseractCommand = command.trim();
        }
    }

    @Value("${ocr.tesseract.language:eng}")
    public void setTesseractLanguage(String language) {
        if (language != null && !language.isBlank()) {
            tesseractLanguage = language.trim();
        }
    }

    @Value("${ocr.tesseract.psm:6}")
    public void setPageSegmentationMode(int psm) {
        pageSegmentationMode = psm;
    }

    @Value("${ocr.tesseract.oem:1}")
    public void setEngineMode(int oem) {
        engineMode = oem;
    }

    @Value("${ocr.temp-root:${java.io.tmpdir}}")
    public void setTempRoot(String root) {
        if (root != null && !root.isBlank()) {
            tempRoot = Paths.get(root.trim(), "smartshala-ocr");
        }
    }

    public static Map<String, String> detectDocumentText(List<byte[]> imageByteArrays) throws IOException {
        Map<String, String> rawAnswers = detectDocumentRawText(imageByteArrays);
        Map<String, String> cleanedAnswers = new HashMap<>();
        for (Map.Entry<String, String> entry : rawAnswers.entrySet()) {
            cleanedAnswers.put(entry.getKey(), summarizeText(entry.getValue()));
        }
        return cleanedAnswers;
    }

    public static Map<String, String> detectDocumentRawText(List<byte[]> imageByteArrays) throws IOException {
        Map<String, String> answers = new HashMap<>();
        if (imageByteArrays == null || imageByteArrays.isEmpty()) {
            return answers;
        }

        String executable = resolveTesseractExecutable();
        ensureTempRoot();

        for (int i = 0; i < imageByteArrays.size(); i++) {
            byte[] imageBytes = imageByteArrays.get(i);
            String key = String.valueOf(i + 1);

            if (imageBytes == null || imageBytes.length == 0) {
                answers.put(key, "");
                continue;
            }

            Path inputFile = writePreparedImage(imageBytes, i + 1);
            try {
                String extractedText = runTesseract(executable, inputFile);
                answers.put(key, extractedText == null ? "" : extractedText.trim());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IOException("Tesseract OCR interrupted for image " + (i + 1), e);
            } finally {
                try {
                    Files.deleteIfExists(inputFile);
                } catch (IOException cleanupError) {
                    System.err.println("Could not delete OCR temp file: " + cleanupError.getMessage());
                }
            }
        }

        return answers;
    }

    private static String resolveTesseractExecutable() throws IOException {
        String configured = firstNonBlank(
                tesseractCommand,
                System.getProperty("ocr.tesseract.command"),
                System.getenv("OCR_TESSERACT_COMMAND")
        );

        if (configured != null && !configured.isBlank() && isExecutableReachable(configured.trim())) {
            return configured.trim();
        }

        List<String> commonWindowsPaths = List.of(
                "C:\\Program Files\\Tesseract-OCR\\tesseract.exe",
                "C:\\Program Files (x86)\\Tesseract-OCR\\tesseract.exe"
        );
        for (String candidate : commonWindowsPaths) {
            if (isExecutableReachable(candidate)) {
                return candidate;
            }
        }

        throw new IOException(
                "Tesseract executable not found. Install Tesseract OCR or set ocr.tesseract.command " +
                "to the full path of tesseract.exe (for example: C:\\\\Program Files\\\\Tesseract-OCR\\\\tesseract.exe)."
        );
    }

    private static String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value;
            }
        }
        return null;
    }

    private static boolean isExecutableReachable(String command) {
        try {
            ProcessBuilder processBuilder;
            if (command.contains("\\") || command.contains("/") || command.endsWith(".exe")) {
                processBuilder = new ProcessBuilder(command, "--version");
            } else {
                processBuilder = new ProcessBuilder("cmd", "/c", command, "--version");
            }
            processBuilder.redirectErrorStream(true);
            Process process = processBuilder.start();
            String output;
            try (InputStream inputStream = process.getInputStream()) {
                output = new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
            }
            process.waitFor();
            return output != null;
        } catch (IOException | InterruptedException ex) {
            if (ex instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            return false;
        }
    }

    private static void ensureTempRoot() throws IOException {
        if (!Files.exists(tempRoot)) {
            Files.createDirectories(tempRoot);
        }
    }

    private static Path writePreparedImage(byte[] imageBytes, int index) throws IOException {
        Path tempInput = Files.createTempFile(tempRoot, "page-" + String.format("%03d", index) + "-", ".png");

        BufferedImage sourceImage = readImage(imageBytes);
        if (sourceImage == null) {
            Files.write(tempInput, imageBytes);
            return tempInput;
        }

        BufferedImage preprocessed = preprocessForOcr(sourceImage);
        ImageIO.write(preprocessed, "png", tempInput.toFile());
        return tempInput;
    }

    private static BufferedImage readImage(byte[] imageBytes) throws IOException {
        try (InputStream inputStream = new java.io.ByteArrayInputStream(imageBytes)) {
            return ImageIO.read(inputStream);
        }
    }

    private static BufferedImage preprocessForOcr(BufferedImage source) {
        BufferedImage gray = new BufferedImage(source.getWidth(), source.getHeight(), BufferedImage.TYPE_BYTE_GRAY);
        Graphics2D graphics = gray.createGraphics();
        graphics.drawImage(source, 0, 0, null);
        graphics.dispose();

        BufferedImage binary = new BufferedImage(gray.getWidth(), gray.getHeight(), BufferedImage.TYPE_BYTE_BINARY);
        WritableRaster targetRaster = binary.getRaster();
        WritableRaster sourceRaster = gray.getRaster();

        for (int x = 0; x < gray.getWidth(); x++) {
            for (int y = 0; y < gray.getHeight(); y++) {
                int luminance = sourceRaster.getSample(x, y, 0);
                targetRaster.setSample(x, y, 0, luminance > 180 ? 1 : 0);
            }
        }
        return binary;
    }

    private static String runTesseract(String executable, Path inputFile) throws IOException, InterruptedException {
        List<String> command = new ArrayList<>();
        command.add(executable);
        command.add(inputFile.toAbsolutePath().toString());
        command.add("stdout");
        command.add("-l");
        command.add(tesseractLanguage);
        command.add("--psm");
        command.add(String.valueOf(pageSegmentationMode));
        command.add("--oem");
        command.add(String.valueOf(engineMode));

        ProcessBuilder processBuilder = new ProcessBuilder(command);
        processBuilder.redirectErrorStream(true);

        Process process = processBuilder.start();
        String output;
        try (InputStream processOutput = process.getInputStream()) {
            output = new String(processOutput.readAllBytes(), StandardCharsets.UTF_8);
        }

        int exitCode = process.waitFor();
        if (exitCode != 0) {
            throw new IOException("Tesseract exited with code " + exitCode + ": " + output.trim());
        }

        return output;
    }

    public static String normalizeText(String text) {
        if (text == null) return "";
        String trimmed = text.trim();
        if (trimmed.isEmpty()) return "";

        String[] lines = trimmed.split("\\R");
        if (lines.length > 1 && looksLikeHeader(lines[0])) {
            StringBuilder builder = new StringBuilder();
            for (int i = 1; i < lines.length; i++) {
                String line = lines[i].trim();
                if (!line.isEmpty()) {
                    builder.append(line).append(' ');
                }
            }
            return builder.toString().trim();
        }

        return trimmed;
    }

    public static String summarizeText(String text) {
        String cleaned = normalizeText(text);
        if (cleaned.isEmpty()) return "";

        String[] sentences = cleaned.split("(?<=[.!?])\\s+");
        StringBuilder builder = new StringBuilder();

        for (String sentence : sentences) {
            String piece = sentence.trim();
            if (piece.isEmpty()) {
                continue;
            }

            if (builder.length() > 0) {
                builder.append(' ');
            }
            builder.append(piece);

            if (builder.length() >= 300 || builder.toString().split("\\s+").length >= 60) {
                break;
            }
        }

        String summary = builder.toString().trim();
        if (!summary.isEmpty()) {
            return summary;
        }

        return cleaned.length() <= 220 ? cleaned : cleaned.substring(0, 220).trim() + "...";
    }

    private static boolean looksLikeHeader(String line) {
        if (line == null) return false;
        String normalized = line.trim().toLowerCase();
        return normalized.matches("^(ans|answer|q|question|ques)[\\s\\-\\.]*\\d*.*$")
                || normalized.matches("^\\d+[\\.\\)]\\s*$");
    }
}
