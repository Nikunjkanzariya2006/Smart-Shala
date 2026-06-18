package SmartShala.SmartShala.Service;

import SmartShala.SmartShala.Entities.Teacher;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

public class ExcelDataExtractorTeacher {

    public static List<Teacher> getListOfTeachers(MultipartFile multipartFile) throws IOException {

        List<Teacher> teacherList = new ArrayList<>();

        XSSFWorkbook workbook = new XSSFWorkbook(multipartFile.getInputStream());
        XSSFSheet sheet = workbook.getSheetAt(0);

        Iterator<Row> rowIterator = sheet.iterator();

        // skip header row
        if (rowIterator.hasNext()) {
            rowIterator.next();
        }

        while (rowIterator.hasNext()) {

            Row row = rowIterator.next();
            if (row == null) continue;

            Teacher temp = new Teacher();

            try {

                Cell c0 = row.getCell(0);
                if (c0 != null) temp.setTeacherId((int) c0.getNumericCellValue());

                Cell c1 = row.getCell(1);
                if (c1 != null) temp.setName(c1.getStringCellValue());

                Cell c2 = row.getCell(2);
                if (c2 != null) temp.setAddress(c2.getStringCellValue());

                Cell c3 = row.getCell(3);
                if (c3 != null) temp.setGender(c3.getStringCellValue().charAt(0));

                Cell c4 = row.getCell(4);
                if (c4 != null) temp.setAge((int) c4.getNumericCellValue());

                Cell c5 = row.getCell(5);
                if (c5 != null) temp.setEmail(c5.getStringCellValue());

                teacherList.add(temp);

            } catch (Exception e) {
                System.out.println("Skipping row due to error: " + e.getMessage());
            }
        }

        workbook.close();
        return teacherList;
    }
}
