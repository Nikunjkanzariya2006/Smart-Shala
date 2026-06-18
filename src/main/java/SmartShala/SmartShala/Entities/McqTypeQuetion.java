package SmartShala.SmartShala.Entities;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;

@Entity
public class McqTypeQuetion {

    @Id
    @GeneratedValue
    int id;

    String quetion;

    @JsonProperty("A")
    String A;

    @JsonProperty("B")
    String B;

    @JsonProperty("C")
    String C;

    @JsonProperty("D")
    String D;

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public String getQuetion() {
        return quetion;
    }

    public void setQuetion(String quetion) {
        this.quetion = quetion;
    }

    @JsonProperty("A")
    public String getA() {
        return A;
    }

    public void setA(String a) {
        A = a;
    }

    @JsonProperty("B")
    public String getB() {
        return B;
    }

    public void setB(String b) {
        B = b;
    }

    @JsonProperty("C")
    public String getC() {
        return C;
    }

    public void setC(String c) {
        C = c;
    }

    @JsonProperty("D")
    public String getD() {
        return D;
    }

    public void setD(String d) {
        D = d;
    }
}
