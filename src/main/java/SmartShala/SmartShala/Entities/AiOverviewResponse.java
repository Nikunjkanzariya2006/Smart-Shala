package SmartShala.SmartShala.Entities;

import java.io.Serial;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

public class AiOverviewResponse implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    private boolean correct;
    private String verdict;
    private int score;
    private String feedback;
    private List<String> strengths = new ArrayList<>();
    private List<String> mistakes = new ArrayList<>();
    private List<String> improvements = new ArrayList<>();

    // No-arg constructor — Jackson deserialization ke liye zaroori
    public AiOverviewResponse() {}

    public boolean isCorrect() {
        return correct;
    }

    public void setCorrect(boolean correct) {
        this.correct = correct;
    }

    public String getVerdict() {
        return verdict;
    }

    public void setVerdict(String verdict) {
        this.verdict = verdict;
    }

    public int getScore() {
        return score;
    }

    public void setScore(int score) {
        this.score = score;
    }

    public String getFeedback() {
        return feedback;
    }

    public void setFeedback(String feedback) {
        this.feedback = feedback;
    }

    public List<String> getStrengths() {
        return strengths;
    }

    public void setStrengths(List<String> strengths) {
        this.strengths = strengths != null ? strengths : new ArrayList<>();
    }

    public List<String> getMistakes() {
        return mistakes;
    }

    public void setMistakes(List<String> mistakes) {
        this.mistakes = mistakes != null ? mistakes : new ArrayList<>();
    }

    public List<String> getImprovements() {
        return improvements;
    }

    public void setImprovements(List<String> improvements) {
        this.improvements = improvements != null ? improvements : new ArrayList<>();
    }
}
