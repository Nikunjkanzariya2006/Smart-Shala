package SmartShala.SmartShala.Service;

import SmartShala.SmartShala.Entities.StudentPerformanceReport;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.InternetAddress;
import java.util.List;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
public class MailService {

    @Value("${MAIL_USERNAME}")
    private String username;

    @Value("${MAIL_PASSWORD}")
    private String password;

    private static final String BRAND_NAME = "SmartShala";
    private static final String MEETING_URL = "https://meet.jit.si/";

    @Autowired
    JavaMailSender javaMailSender;

    public void sendMail(String from, String to, String subject, String body) {
        sendHtmlMail(to, subject, buildSimpleHtml(subject, body));
    }

    public void sendClassNotification(String to, String className, String message) {
        String subject = BRAND_NAME + " | Class Update for " + className;
        sendHtmlMail(to, subject, buildClassNotificationHtml(className, message));
    }

    public void sendTeacherNotification(String to, String teacherName, String message) {
        String subject = BRAND_NAME + " | Teacher Notice";
        sendHtmlMail(to, subject, buildTeacherNotificationHtml(teacherName, message));
    }

    public void sendStudentNotification(String to, String studentName, String message) {
        String subject = BRAND_NAME + " | Student Announcement";
        sendHtmlMail(to, subject, buildStudentNotificationHtml(studentName, message));
    }

    public void sendCredentials(String to, String name, String role, String loginId, String password) {
        String subject = BRAND_NAME + " | Your Login Credentials";
        sendHtmlMail(to, subject, buildCredentialsHtml(name, role, loginId, password));
    }

    public void sendMeetingInvite(String to, String meetingId) {
        String subject = BRAND_NAME + " | Live Session Details";
        String safeMeetingId = escapeHtml(meetingId != null ? meetingId : "");
        String meetingLink = MEETING_URL + (meetingId != null ? meetingId : "") + "?lang=en#config.lobby=false&config.startWithAudioMuted=false";
        String safeLink = escapeHtml(meetingLink);

        StringBuilder sb = new StringBuilder();
        sb.append("<html><body style='margin:0;padding:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#0f172a;'>");
        sb.append("<div style='max-width:600px;margin:0 auto;'>");

        // Header
        sb.append("<div style='background:#14b8a6;padding:24px 28px;'>");
        sb.append("<div style='font-size:22px;font-weight:bold;color:#ffffff;'>").append(BRAND_NAME).append("</div>");
        sb.append("<div style='font-size:14px;color:#e0fdf4;margin-top:4px;'>Live session details</div>");
        sb.append("</div>");

        // Body
        sb.append("<div style='padding:28px;'>");
        sb.append("<p style='margin:0 0 20px;font-size:15px;'>Hi,</p>");

        // Info box (blockquote style)
        sb.append("<div style='border-left:4px solid #14b8a6;background:#f0fdfa;padding:16px 20px;border-radius:4px;margin-bottom:20px;'>");
        sb.append("<p style='margin:0 0 12px;font-size:14px;color:#0f172a;'>You have been invited to a live class meeting.</p>");
        sb.append("<p style='margin:0 0 6px;font-size:14px;color:#0f172a;'>Meeting ID / Link: ").append(safeMeetingId).append("</p>");
        sb.append("<p style='margin:0;font-size:14px;color:#0f172a;'>Join using the meeting button below.</p>");
        sb.append("</div>");

        // Meeting link
        sb.append("<p style='margin:0 0 8px;font-size:14px;'>");
        sb.append("<strong>Meeting link:</strong> ");
        sb.append("<a href='").append(safeLink).append("' style='color:#0d9488;'>").append(safeLink).append("</a>");
        sb.append("</p>");

        sb.append("<p style='margin:0 0 20px;font-size:14px;color:#374151;'>Open the meeting using the button below.</p>");

        // Join button
        sb.append("<a href='").append(safeLink).append("' style='display:inline-block;background:#14b8a6;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:6px;font-size:14px;font-weight:bold;'>Join Meeting</a>");

        // Footer
        sb.append("<p style='margin:28px 0 0;font-size:13px;color:#374151;'>Regards,<br/>").append(BRAND_NAME).append(" Team</p>");
        sb.append("</div></div></body></html>");

        sendHtmlMail(to, subject, sb.toString());
    }

    public void sendMeetingReminder(String to, String meetingId, LocalDateTime scheduledTime) {
        String subject = BRAND_NAME + " | Live Session Details";
        String meetingTime = scheduledTime != null
                ? scheduledTime.format(DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a"))
                : "Soon";
        String safeMeetingId = escapeHtml(meetingId != null ? meetingId : "");
        String meetingLink = MEETING_URL + (meetingId != null ? meetingId : "") + "?lang=en#config.lobby=false&config.startWithAudioMuted=false";
        String safeLink = escapeHtml(meetingLink);

        StringBuilder sb = new StringBuilder();
        sb.append("<html><body style='margin:0;padding:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#0f172a;'>");
        sb.append("<div style='max-width:600px;margin:0 auto;'>");

        // Header
        sb.append("<div style='background:#14b8a6;padding:24px 28px;'>");
        sb.append("<div style='font-size:22px;font-weight:bold;color:#ffffff;'>").append(BRAND_NAME).append("</div>");
        sb.append("<div style='font-size:14px;color:#e0fdf4;margin-top:4px;'>Live session details</div>");
        sb.append("</div>");

        // Body
        sb.append("<div style='padding:28px;'>");
        sb.append("<p style='margin:0 0 20px;font-size:15px;'>Hi,</p>");

        // Info box
        sb.append("<div style='border-left:4px solid #14b8a6;background:#f0fdfa;padding:16px 20px;border-radius:4px;margin-bottom:20px;'>");
        sb.append("<p style='margin:0 0 12px;font-size:14px;color:#0f172a;'>You have been invited to a live class meeting.</p>");
        sb.append("<p style='margin:0 0 6px;font-size:14px;color:#0f172a;'>Meeting ID / Link: ").append(safeMeetingId).append("</p>");
        sb.append("<p style='margin:0 0 6px;font-size:14px;color:#0f172a;'>Scheduled Time: ").append(escapeHtml(meetingTime)).append("</p>");
        sb.append("<p style='margin:0;font-size:14px;color:#0f172a;'>Join using the meeting button below.</p>");
        sb.append("</div>");

        // Meeting link
        sb.append("<p style='margin:0 0 8px;font-size:14px;'>");
        sb.append("<strong>Meeting link:</strong> ");
        sb.append("<a href='").append(safeLink).append("' style='color:#0d9488;'>").append(safeLink).append("</a>");
        sb.append("</p>");

        sb.append("<p style='margin:0 0 20px;font-size:14px;color:#374151;'>Open the meeting using the button below.</p>");

        // Join button
        sb.append("<a href='").append(safeLink).append("' style='display:inline-block;background:#14b8a6;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:6px;font-size:14px;font-weight:bold;'>Join Meeting</a>");

        // Footer
        sb.append("<p style='margin:28px 0 0;font-size:13px;color:#374151;'>Regards,<br/>").append(BRAND_NAME).append(" Team</p>");
        sb.append("</div></div></body></html>");

        sendHtmlMail(to, subject, sb.toString());
    }

    public void sendStudentPerformanceReport(
            String to,
            String studentName,
            String testName,
            StudentPerformanceReport report,
            String subjectName) {

        String safeSubject = (testName != null ? testName : "Your Test")
                .replaceAll("[\r\n]", " ").trim();
        String emailSubject = BRAND_NAME + " | Performance Report for " + safeSubject;
        sendHtmlMail(to, emailSubject, buildPerformanceReportHtml(studentName, testName, subjectName, report));
    }

    // ── Core send method ──────────────────────────────────────────────────────
    private void sendHtmlMail(String to, String subject, String htmlBody) {
        try {
            java.util.Properties props = new java.util.Properties();
            props.put("mail.smtp.auth", "true");
            props.put("mail.smtp.starttls.enable", "true");
            props.put("mail.smtp.host", "smtp.gmail.com");
            props.put("mail.smtp.port", "587");
            props.put("mail.smtp.ssl.trust", "smtp.gmail.com");


            jakarta.mail.Session session = jakarta.mail.Session.getInstance(props,
                new jakarta.mail.Authenticator() {
                    protected jakarta.mail.PasswordAuthentication getPasswordAuthentication() {
                        return new jakarta.mail.PasswordAuthentication(username, password);
                    }
                });

            MimeMessage message = new MimeMessage(session);
            message.setFrom(new InternetAddress(username));
            message.setRecipient(MimeMessage.RecipientType.TO, new InternetAddress(to));
            message.setSubject(subject, "UTF-8");
            message.setContent(htmlBody, "text/html; charset=UTF-8");
            jakarta.mail.Transport.send(message);

        } catch (Exception e) {
            throw new IllegalStateException("Failed to send email: " + e.getMessage(), e);
        }
    }

    // ── HTML builders — all use StringBuilder, NO .formatted() ──────────────

    // Generic fallback (used by sendMail only)
    private String buildSimpleHtml(String title, String body) {
        StringBuilder sb = new StringBuilder();
        sb.append("<html><body style='margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;'>");
        sb.append("<div style='max-width:600px;margin:32px auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;'>");
        sb.append("<div style='background:linear-gradient(135deg,#1e40af,#3b82f6);padding:28px 32px;'>");
        sb.append("<div style='font-size:24px;font-weight:bold;color:#ffffff;letter-spacing:1px;'>").append(BRAND_NAME).append("</div>");
        sb.append("<div style='font-size:13px;color:#bfdbfe;margin-top:4px;'>Smart Learning Platform</div>");
        sb.append("</div>");
        sb.append("<div style='padding:32px;'>");
        sb.append("<h2 style='margin:0 0 16px;font-size:20px;color:#1e293b;'>").append(escapeHtml(title)).append("</h2>");
        sb.append("<p style='margin:0 0 24px;font-size:15px;line-height:1.8;color:#334155;'>").append(escapeHtml(body).replace("\n", "<br/>")).append("</p>");
        sb.append("</div>");
        sb.append("<div style='background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 32px;text-align:center;'>");
        sb.append("<p style='margin:0;font-size:12px;color:#94a3b8;'>").append(BRAND_NAME).append(" &mdash; Smart Learning Platform</p>");
        sb.append("</div></div></body></html>");
        return sb.toString();
    }

    // ── Broadcast: Class Notification ────────────────────────────────────────
    private String buildClassNotificationHtml(String className, String message) {
        String safeClass   = escapeHtml(className != null ? className : "Your Class");
        String safeMessage = escapeHtml(message   != null ? message   : "").replace("\n", "<br/>");

        StringBuilder sb = new StringBuilder();
        sb.append("<html><body style='margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;'>");
        sb.append("<div style='max-width:600px;margin:32px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 24px rgba(0,0,0,0.07);'>");

        // Header
        sb.append("<div style='background:linear-gradient(135deg,#1d4ed8,#2563eb);padding:32px;'>");
        sb.append("<table width='100%' cellspacing='0' cellpadding='0'><tr>");
        sb.append("<td>");
        sb.append("<div style='font-size:26px;font-weight:bold;color:#ffffff;letter-spacing:1px;'>").append(BRAND_NAME).append("</div>");
        sb.append("<div style='font-size:13px;color:#bfdbfe;margin-top:4px;'>Smart Learning Platform</div>");
        sb.append("</td>");
        sb.append("<td align='right'>");
        sb.append("<div style='background:rgba(255,255,255,0.15);border-radius:8px;padding:8px 16px;display:inline-block;'>");
        sb.append("<div style='font-size:12px;color:#dbeafe;text-transform:uppercase;letter-spacing:1px;'>Class Notice</div>");
        sb.append("</div></td></tr></table>");
        sb.append("</div>");

        // Class badge
        sb.append("<div style='background:#eff6ff;border-bottom:1px solid #dbeafe;padding:14px 32px;'>");
        sb.append("<table cellspacing='0' cellpadding='0'><tr>");
        sb.append("<td style='padding-right:10px;'><div style='width:10px;height:10px;background:#2563eb;border-radius:50%;'></div></td>");
        sb.append("<td><span style='font-size:14px;color:#1e40af;font-weight:bold;'>").append(safeClass).append("</span>");
        sb.append("<span style='font-size:13px;color:#64748b;margin-left:8px;'>Class Update</span></td>");
        sb.append("</tr></table>");
        sb.append("</div>");

        // Body
        sb.append("<div style='padding:32px;'>");
        sb.append("<p style='margin:0 0 8px;font-size:15px;color:#1e293b;font-weight:bold;'>Dear Student,</p>");
        sb.append("<p style='margin:0 0 24px;font-size:13px;color:#64748b;'>You have received an important announcement from the administration.</p>");

        // Message box
        sb.append("<div style='background:#f8fafc;border:1px solid #e2e8f0;border-left:5px solid #2563eb;border-radius:10px;padding:20px 24px;margin-bottom:24px;'>");
        sb.append("<div style='font-size:12px;text-transform:uppercase;color:#64748b;letter-spacing:1px;margin-bottom:10px;'>Message</div>");
        sb.append("<div style='font-size:15px;line-height:1.8;color:#0f172a;'>").append(safeMessage).append("</div>");
        sb.append("</div>");

        sb.append("<p style='margin:0;font-size:13px;color:#64748b;'>If you have any queries, please contact your class teacher.</p>");
        sb.append("</div>");

        // Footer
        sb.append("<div style='background:#1e293b;padding:20px 32px;'>");
        sb.append("<table width='100%' cellspacing='0' cellpadding='0'><tr>");
        sb.append("<td><div style='font-size:14px;color:#94a3b8;'>Regards,<br/><strong style='color:#e2e8f0;'>").append(BRAND_NAME).append(" Team</strong></div></td>");
        sb.append("<td align='right'><div style='font-size:11px;color:#475569;'>This is an automated notification.<br/>Please do not reply to this email.</div></td>");
        sb.append("</tr></table>");
        sb.append("</div>");

        sb.append("</div></body></html>");
        return sb.toString();
    }

    // ── Broadcast: Teacher Notification ──────────────────────────────────────
    private String buildTeacherNotificationHtml(String teacherName, String message) {
        String safeName    = escapeHtml(teacherName != null ? teacherName : "Teacher");
        String safeMessage = escapeHtml(message     != null ? message     : "").replace("\n", "<br/>");

        StringBuilder sb = new StringBuilder();
        sb.append("<html><body style='margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;'>");
        sb.append("<div style='max-width:600px;margin:32px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 24px rgba(0,0,0,0.07);'>");

        // Header
        sb.append("<div style='background:linear-gradient(135deg,#065f46,#059669);padding:32px;'>");
        sb.append("<table width='100%' cellspacing='0' cellpadding='0'><tr>");
        sb.append("<td>");
        sb.append("<div style='font-size:26px;font-weight:bold;color:#ffffff;letter-spacing:1px;'>").append(BRAND_NAME).append("</div>");
        sb.append("<div style='font-size:13px;color:#a7f3d0;margin-top:4px;'>Smart Learning Platform</div>");
        sb.append("</td>");
        sb.append("<td align='right'>");
        sb.append("<div style='background:rgba(255,255,255,0.15);border-radius:8px;padding:8px 16px;'>");
        sb.append("<div style='font-size:12px;color:#d1fae5;text-transform:uppercase;letter-spacing:1px;'>Staff Notice</div>");
        sb.append("</div></td></tr></table>");
        sb.append("</div>");

        // Recipient badge
        sb.append("<div style='background:#ecfdf5;border-bottom:1px solid #d1fae5;padding:14px 32px;'>");
        sb.append("<table cellspacing='0' cellpadding='0'><tr>");
        sb.append("<td style='padding-right:10px;'><div style='width:10px;height:10px;background:#059669;border-radius:50%;'></div></td>");
        sb.append("<td><span style='font-size:14px;color:#065f46;font-weight:bold;'>").append(safeName).append("</span>");
        sb.append("<span style='font-size:13px;color:#64748b;margin-left:8px;'>Faculty Member</span></td>");
        sb.append("</tr></table>");
        sb.append("</div>");

        // Body
        sb.append("<div style='padding:32px;'>");
        sb.append("<p style='margin:0 0 8px;font-size:15px;color:#1e293b;font-weight:bold;'>Dear ").append(safeName).append(",</p>");
        sb.append("<p style='margin:0 0 24px;font-size:13px;color:#64748b;'>You have received an important notice from the administration.</p>");

        // Message box
        sb.append("<div style='background:#f0fdf4;border:1px solid #bbf7d0;border-left:5px solid #059669;border-radius:10px;padding:20px 24px;margin-bottom:24px;'>");
        sb.append("<div style='font-size:12px;text-transform:uppercase;color:#065f46;letter-spacing:1px;margin-bottom:10px;'>Notice</div>");
        sb.append("<div style='font-size:15px;line-height:1.8;color:#0f172a;'>").append(safeMessage).append("</div>");
        sb.append("</div>");

        sb.append("<p style='margin:0;font-size:13px;color:#64748b;'>Please acknowledge this message with the administration if required.</p>");
        sb.append("</div>");

        // Footer
        sb.append("<div style='background:#1e293b;padding:20px 32px;'>");
        sb.append("<table width='100%' cellspacing='0' cellpadding='0'><tr>");
        sb.append("<td><div style='font-size:14px;color:#94a3b8;'>Regards,<br/><strong style='color:#e2e8f0;'>").append(BRAND_NAME).append(" Administration</strong></div></td>");
        sb.append("<td align='right'><div style='font-size:11px;color:#475569;'>This is an automated notification.<br/>Please do not reply to this email.</div></td>");
        sb.append("</tr></table>");
        sb.append("</div>");

        sb.append("</div></body></html>");
        return sb.toString();
    }

    // ── Broadcast: Student Notification ──────────────────────────────────────
    private String buildStudentNotificationHtml(String studentName, String message) {
        String safeName    = escapeHtml(studentName != null ? studentName : "Student");
        String safeMessage = escapeHtml(message     != null ? message     : "").replace("\n", "<br/>");

        StringBuilder sb = new StringBuilder();
        sb.append("<html><body style='margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;'>");
        sb.append("<div style='max-width:600px;margin:32px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 24px rgba(0,0,0,0.07);'>");

        // Header
        sb.append("<div style='background:linear-gradient(135deg,#7c2d12,#ea580c);padding:32px;'>");
        sb.append("<table width='100%' cellspacing='0' cellpadding='0'><tr>");
        sb.append("<td>");
        sb.append("<div style='font-size:26px;font-weight:bold;color:#ffffff;letter-spacing:1px;'>").append(BRAND_NAME).append("</div>");
        sb.append("<div style='font-size:13px;color:#fed7aa;margin-top:4px;'>Smart Learning Platform</div>");
        sb.append("</td>");
        sb.append("<td align='right'>");
        sb.append("<div style='background:rgba(255,255,255,0.15);border-radius:8px;padding:8px 16px;'>");
        sb.append("<div style='font-size:12px;color:#ffedd5;text-transform:uppercase;letter-spacing:1px;'>Announcement</div>");
        sb.append("</div></td></tr></table>");
        sb.append("</div>");

        // Recipient badge
        sb.append("<div style='background:#fff7ed;border-bottom:1px solid #fed7aa;padding:14px 32px;'>");
        sb.append("<table cellspacing='0' cellpadding='0'><tr>");
        sb.append("<td style='padding-right:10px;'><div style='width:10px;height:10px;background:#ea580c;border-radius:50%;'></div></td>");
        sb.append("<td><span style='font-size:14px;color:#9a3412;font-weight:bold;'>").append(safeName).append("</span>");
        sb.append("<span style='font-size:13px;color:#64748b;margin-left:8px;'>Student</span></td>");
        sb.append("</tr></table>");
        sb.append("</div>");

        // Body
        sb.append("<div style='padding:32px;'>");
        sb.append("<p style='margin:0 0 8px;font-size:15px;color:#1e293b;font-weight:bold;'>Dear ").append(safeName).append(",</p>");
        sb.append("<p style='margin:0 0 24px;font-size:13px;color:#64748b;'>You have an important announcement from your school administration.</p>");

        // Message box
        sb.append("<div style='background:#fff7ed;border:1px solid #fdba74;border-left:5px solid #ea580c;border-radius:10px;padding:20px 24px;margin-bottom:24px;'>");
        sb.append("<div style='font-size:12px;text-transform:uppercase;color:#9a3412;letter-spacing:1px;margin-bottom:10px;'>Announcement</div>");
        sb.append("<div style='font-size:15px;line-height:1.8;color:#0f172a;'>").append(safeMessage).append("</div>");
        sb.append("</div>");

        // Info note
        sb.append("<div style='background:#f8fafc;border-radius:8px;padding:14px 18px;border:1px solid #e2e8f0;'>");
        sb.append("<table cellspacing='0' cellpadding='0'><tr>");
        sb.append("<td valign='top' style='padding-right:10px;font-size:18px;'>&#128218;</td>");
        sb.append("<td><div style='font-size:13px;color:#475569;'>Stay updated with all announcements on the SmartShala platform. Your progress matters to us!</div></td>");
        sb.append("</tr></table>");
        sb.append("</div>");
        sb.append("</div>");

        // Footer
        sb.append("<div style='background:#1e293b;padding:20px 32px;'>");
        sb.append("<table width='100%' cellspacing='0' cellpadding='0'><tr>");
        sb.append("<td><div style='font-size:14px;color:#94a3b8;'>Regards,<br/><strong style='color:#e2e8f0;'>").append(BRAND_NAME).append(" Team</strong></div></td>");
        sb.append("<td align='right'><div style='font-size:11px;color:#475569;'>This is an automated notification.<br/>Please do not reply to this email.</div></td>");
        sb.append("</tr></table>");
        sb.append("</div>");

        sb.append("</div></body></html>");
        return sb.toString();
    }

    private String buildPerformanceReportHtml(
            String studentName,
            String testName,
            String subjectName,
            StudentPerformanceReport report) {

        // Safely escape all dynamic values — no .formatted() used anywhere
        String safeStudent  = escapeHtml(studentName  != null ? studentName  : "Student");
        String safeTest     = escapeHtml(testName     != null ? testName     : "Your Test");
        String safeSubject  = escapeHtml(subjectName  != null ? subjectName  : "Subject");
        String performance  = escapeHtml(report != null ? report.getOverallPerformance() : "N/A");
        String shortSummary = escapeHtml(report != null ? report.getShortSummary()       : "").replace("\n", "<br/>");
        int    score        = report != null ? report.getOverallScore() : 0;

        String strengths      = renderList(report != null ? report.getStrengths()      : List.of(), "#16a34a");
        String weaknesses     = renderList(report != null ? report.getWeaknesses()     : List.of(), "#dc2626");
        String recommendations= renderList(report != null ? report.getRecommendations(): List.of(), "#7c3aed");

        StringBuilder sb = new StringBuilder();
        sb.append("<html>");
        sb.append("<body style='margin:0;padding:0;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;'>");
        sb.append("<div style='max-width:760px;margin:0 auto;padding:24px;'>");
        sb.append("<div style='background:#fff;border-radius:18px;overflow:hidden;border:1px solid #e2e8f0;'>");

        // Header
        sb.append("<div style='background:linear-gradient(135deg,#0f172a,#6d28d9);padding:28px;color:#fff;'>");
        sb.append("<h1 style='margin:0;font-size:28px;'>Your Result Summary is Ready</h1>");
        sb.append("<p style='margin:10px 0 0;font-size:15px;opacity:0.92;'>A quick AI review of your uploaded answer sheet.</p>");
        sb.append("</div>");

        // Body
        sb.append("<div style='padding:28px;'>");
        sb.append("<p style='margin:0 0 14px;font-size:15px;'>Hi ").append(safeStudent).append(",</p>");
        sb.append("<p style='margin:0 0 18px;font-size:14px;color:#475569;'>We reviewed your uploaded answer sheet for <strong>")
          .append(safeTest).append("</strong> in <strong>").append(safeSubject).append("</strong>.</p>");

        // Score + performance — table layout (flex not supported in all email clients)
        sb.append("<table width='100%' cellspacing='0' cellpadding='0' style='border-collapse:collapse;margin:20px 0;'><tr>");
        sb.append("<td width='35%' valign='top' style='padding-right:12px;'>");
        sb.append("<div style='background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:18px;'>");
        sb.append("<div style='font-size:12px;text-transform:uppercase;color:#64748b;'>Overall Score</div>");
        sb.append("<div style='font-size:36px;font-weight:700;color:#6d28d9;margin-top:6px;'>").append(score).append("</div>");
        sb.append("</div></td>");
        sb.append("<td width='65%' valign='top'>");
        sb.append("<div style='background:#faf5ff;border:1px solid #e9d5ff;border-radius:14px;padding:18px;'>");
        sb.append("<div style='font-size:12px;text-transform:uppercase;color:#7c3aed;'>Overall Performance</div>");
        sb.append("<div style='font-size:15px;line-height:1.7;color:#312e81;margin-top:6px;'>").append(performance).append("</div>");
        sb.append("</div></td></tr></table>");

        // Summary
        sb.append("<div style='background:#f8fafc;border:1px solid #e2e8f0;border-left:5px solid #0f172a;border-radius:14px;padding:18px;margin:18px 0;'>");
        sb.append("<div style='font-size:13px;font-weight:bold;color:#0f172a;margin-bottom:10px;'>Quick Summary</div>");
        sb.append("<div style='font-size:14px;line-height:1.8;color:#334155;'>").append(shortSummary).append("</div>");
        sb.append("</div>");

        // 3-column table
        sb.append("<table width='100%' cellspacing='0' cellpadding='0' style='border-collapse:collapse;'><tr>");
        sb.append("<td width='33%' valign='top' style='padding-right:8px;'>");
        sb.append("<div style='background:#f0fdf4;border:1px solid #bbf7d0;border-radius:14px;padding:16px;'>");
        sb.append("<div style='font-size:13px;font-weight:bold;color:#166534;margin-bottom:10px;'>Strengths</div>");
        sb.append(strengths).append("</div></td>");
        sb.append("<td width='33%' valign='top' style='padding:0 4px;'>");
        sb.append("<div style='background:#fef2f2;border:1px solid #fecaca;border-radius:14px;padding:16px;'>");
        sb.append("<div style='font-size:13px;font-weight:bold;color:#991b1b;margin-bottom:10px;'>Weaknesses</div>");
        sb.append(weaknesses).append("</div></td>");
        sb.append("<td width='33%' valign='top' style='padding-left:8px;'>");
        sb.append("<div style='background:#faf5ff;border:1px solid #e9d5ff;border-radius:14px;padding:16px;'>");
        sb.append("<div style='font-size:13px;font-weight:bold;color:#6b21a8;margin-bottom:10px;'>Recommendations</div>");
        sb.append(recommendations).append("</div></td></tr></table>");

        sb.append("<p style='margin:22px 0 0;font-size:13px;color:#64748b;'>This report is generated from OCR extracted answer-sheet text and AI review.</p>");
        sb.append("<p style='margin:18px 0 0;font-size:13px;color:#64748b;'>Regards,<br/>").append(BRAND_NAME).append(" Team</p>");
        sb.append("</div></div></div></body></html>");

        return sb.toString();
    }

    private String buildCredentialsHtml(String name, String role, String loginId, String password) {
        String safeName = escapeHtml(name != null ? name : "User");
        String safeRole = escapeHtml(role != null ? role : "");
        String safeId   = escapeHtml(loginId != null ? loginId : "");
        String safePass = escapeHtml(password != null ? password : "");

        StringBuilder sb = new StringBuilder();
        sb.append("<html><body style='margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;'>");
        sb.append("<div style='max-width:600px;margin:32px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 24px rgba(0,0,0,0.07);'>");

        // Header
        sb.append("<div style='background:linear-gradient(135deg,#1e40af,#3b82f6);padding:32px;'>");
        sb.append("<div style='font-size:26px;font-weight:bold;color:#ffffff;letter-spacing:1px;'>").append(BRAND_NAME).append("</div>");
        sb.append("<div style='font-size:13px;color:#bfdbfe;margin-top:4px;'>Smart Learning Platform &mdash; Account Created</div>");
        sb.append("</div>");

        // Body
        sb.append("<div style='padding:32px;'>");
        sb.append("<p style='margin:0 0 8px;font-size:16px;color:#1e293b;font-weight:bold;'>Welcome, ").append(safeName).append("!</p>");
        sb.append("<p style='margin:0 0 24px;font-size:14px;color:#64748b;'>Your SmartShala ").append(safeRole).append(" account has been created. Use the credentials below to log in.</p>");

        // Credentials box
        sb.append("<div style='background:#eff6ff;border:1px solid #bfdbfe;border-left:5px solid #2563eb;border-radius:10px;padding:24px;margin-bottom:24px;'>");
        sb.append("<div style='font-size:12px;text-transform:uppercase;color:#1e40af;letter-spacing:1px;margin-bottom:16px;font-weight:bold;'>Your Login Credentials</div>");

        sb.append("<table cellspacing='0' cellpadding='0'>");
        sb.append("<tr><td style='font-size:14px;color:#475569;padding-bottom:10px;padding-right:20px;'>Login ID</td>");
        sb.append("<td style='font-size:15px;font-weight:bold;color:#0f172a;padding-bottom:10px;font-family:monospace;background:#dbeafe;padding:4px 12px;border-radius:6px;'>").append(safeId).append("</td></tr>");
        sb.append("<tr><td style='font-size:14px;color:#475569;padding-top:10px;padding-right:20px;'>Password</td>");
        sb.append("<td style='font-size:15px;font-weight:bold;color:#0f172a;padding-top:10px;font-family:monospace;background:#dbeafe;padding:4px 12px;border-radius:6px;'>").append(safePass).append("</td></tr>");
        sb.append("</table>");
        sb.append("</div>");

        sb.append("<p style='margin:0 0 8px;font-size:13px;color:#dc2626;font-weight:bold;'>&#9888; Important: Please keep your credentials safe and do not share them with anyone.</p>");
        sb.append("<p style='margin:0;font-size:13px;color:#64748b;'>If you face any issues logging in, contact your administrator.</p>");
        sb.append("</div>");

        // Footer
        sb.append("<div style='background:#1e293b;padding:20px 32px;'>");
        sb.append("<table width='100%' cellspacing='0' cellpadding='0'><tr>");
        sb.append("<td><div style='font-size:14px;color:#94a3b8;'>Regards,<br/><strong style='color:#e2e8f0;'>").append(BRAND_NAME).append(" Team</strong></div></td>");
        sb.append("<td align='right'><div style='font-size:11px;color:#475569;'>This is an automated notification.<br/>Please do not reply to this email.</div></td>");
        sb.append("</tr></table>");
        sb.append("</div>");

        sb.append("</div></body></html>");
        return sb.toString();
    }

    private String renderList(List<String> items, String accentColor) {
        if (items == null || items.isEmpty()) {
            return "<div style='font-size:13px;color:#64748b;'>No items available.</div>";
        }
        StringBuilder sb = new StringBuilder();
        sb.append("<ul style='margin:0;padding-left:18px;font-size:14px;line-height:1.8;'>");
        for (String item : items) {
            sb.append("<li style='margin-bottom:6px;color:#0f172a;'>").append(escapeHtml(item)).append("</li>");
        }
        sb.append("</ul>");
        return sb.toString();
    }


    private String escapeHtml(String value) {
        if (value == null) return "";
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
