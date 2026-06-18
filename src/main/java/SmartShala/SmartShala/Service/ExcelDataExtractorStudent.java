package SmartShala.SmartShala.Service;

import SmartShala.SmartShala.Entities.Student;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

@Component
public class ExcelDataExtractorStudent {

    @Autowired
    ClassroomService classroomService;

    // ---------- SAFE INT ----------
    private int getInt(Cell cell) {
        if (cell == null) return 0;

        try {
            if (cell.getCellType() == CellType.NUMERIC) {
                return (int) cell.getNumericCellValue();
            } else if (cell.getCellType() == CellType.STRING) {
                return Integer.parseInt(cell.getStringCellValue().trim());
            }
        } catch (Exception e) {
            return 0;
        }
        return 0;
    }

    // ---------- SAFE STRING ----------
    private String getString(Cell cell) {
        if (cell == null) return "";

        try {
            if (cell.getCellType() == CellType.STRING) {
                return cell.getStringCellValue();
            } else if (cell.getCellType() == CellType.NUMERIC) {
                return String.valueOf((int) cell.getNumericCellValue());
            }
        } catch (Exception e) {
            return "";
        }
        return "";
    }

    public List<Student> getListOfStudent(MultipartFile multipartFile) throws IOException {

        List<Student> studentList = new ArrayList<>();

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

            try {

                Student temp = new Student();

                temp.setStudentId(getInt(row.getCell(0)));
                temp.setName(getString(row.getCell(1)));
                temp.setAddress(getString(row.getCell(2)));

                String gender = getString(row.getCell(3));
                if (!gender.isEmpty()) {
                    temp.setGender(gender.charAt(0));
                }

                temp.setAge(getInt(row.getCell(4)));
                temp.setEmail(getString(row.getCell(5)));

                int classNo = getInt(row.getCell(6));
                temp.setClassroom(
                        classroomService.getClassRoomByName("class" + classNo)
                );

                studentList.add(temp);

            } catch (Exception e) {
                System.out.println("Skipping row: " + e.getMessage());
            }
        }

        workbook.close();
        return studentList;
    }
}
