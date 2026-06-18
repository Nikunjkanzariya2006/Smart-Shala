package SmartShala.SmartShala.Entities;

import com.fasterxml.jackson.annotation.JsonBackReference;
import jakarta.persistence.*;

import java.util.List;

@Entity
public class Answer {

    @Id
    @GeneratedValue
    int id;

    @ManyToOne
    @JsonBackReference
    Test test;


    @ElementCollection(fetch = FetchType.EAGER)
    @OrderColumn
    @Column(columnDefinition = "text")
    private List<String> mcqAnswers;

    @ElementCollection(fetch = FetchType.EAGER)
    @OrderColumn
    @Column(columnDefinition = "text")
    private List<String> theoryAnswers;

    @ElementCollection(fetch = FetchType.EAGER)
    @OrderColumn
    @Column(columnDefinition = "text")
    private List<String> rawTheoryAnswers;

    int studentId;

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public Test getTest() {
        return test;
    }

    public void setTest(Test test) {
        this.test = test;
    }

    public List<String> getMcqAnswers() {
        return mcqAnswers;
    }

    public void setMcqAnswers(List<String> mcqAnswers) {
        this.mcqAnswers = mcqAnswers;
    }

    public List<String> getTheoryAnswers() {
        return theoryAnswers;
    }

    public void setTheoryAnswers(List<String> theoryAnswers) {
        this.theoryAnswers = theoryAnswers;
    }

    public List<String> getRawTheoryAnswers() {
        return rawTheoryAnswers;
    }

    public void setRawTheoryAnswers(List<String> rawTheoryAnswers) {
        this.rawTheoryAnswers = rawTheoryAnswers;
    }

    public int getStudentId() {
        return studentId;
    }

    public void setStudentId(int studentId) {
        this.studentId = studentId;
    }
}
