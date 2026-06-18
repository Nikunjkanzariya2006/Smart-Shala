package SmartShala.SmartShala.Entities;


import jakarta.persistence.Entity;
import jakarta.persistence.Id;

@Entity
public class Notice {


    @Id
    private Long id;
    String showTo;
    String Description;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getShowTo() {
        return showTo;
    }

    public void setShowTo(String showTo) {
        this.showTo = showTo;
    }

    public String getDescription() {
        return Description;
    }
    public void setDescription(String description) {
        Description = description;
    }

}
