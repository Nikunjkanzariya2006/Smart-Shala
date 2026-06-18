import { BrowserRouter as Router, Route, Routes, Navigate } from "react-router-dom";
import "./App.css";
import AdminHome from "./admin/Admin/AdminHome";
import StudentList from "./admin/Admin/Pages/StudentList";
import AdminClass from "./admin/Admin/Pages/AdminClass";
import ExamForm from "./Teacher/components/ExamForm";
import Layout from "./Teacher/Layout";
import About from "./Teacher/pages/About";
import Contact from "./Teacher/pages/Contact";
import Home from "./Teacher/pages/Home";
import SubjectTests from "./Teacher/components/SubjectTests";
import StudentHome from "./Student/Pages/StudentHome";
import SubjectWiseTest from "./Student/Pages/SubjectWiseTests";
import GiveTest from "./Student/Pages/GiveTest";
import SubjectWiseTests from "./Student/Pages/SubjectWiseTests";
import Login from "./Login";
import AppLayout from "./AppLayout";
import StudentLayout from "./StudentLayout";
import GenerateTest from "./Teacher/components/GenerateTest";
import EvaluateTest from "./Teacher/pages/EvaluateTest";
import ViewResult from "./Student/Pages/ViewResult";
import ViewAnswers from "./Student/Pages/ViewAnswer";
import AiOverview from "./Student/Pages/AiOverview";
import UploadAnswerSheet from "./Student/Pages/UploadAnswerSheet";
import ExcelUploader from "./admin/StudentExcelUploader";
import TeacherRegistrationForm from "./Teacher/components/TeacherRegistrationForm ";
import ClassList from "./admin/Admin/Components/ClassData";
import ClassDetails from "./admin/Admin/Pages/ClassDetails";
import TeacherExcelUploder from "./admin/TeacherExcelUploder";
import StudentRegistration from "./admin/Admin/Pages/StudentRegistration";
import SendNotifications from "./admin/Admin/Pages/SendNotifications";
import NotifyMeetingPage from "./Teacher/pages/NotifyMeetingPage";
import ScheduleMeetingPage from "./Teacher/pages/ScheduleMeetingPage";

// ProtectedRoute: Redirect to /login if no token
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Admin Layout */}
        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<ClassList />} />
          <Route path="/class" element={<ClassList />} />
          <Route path="/class-details" element={<ClassDetails />} />
          <Route path="/class-details/:name" element={<ClassDetails />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="/excelupload" element={<ExcelUploader />} />
          <Route path="/teacherexcelupload" element={<TeacherExcelUploder />} />
          <Route path="/teacherRegistration" element={<TeacherRegistrationForm />} />
          <Route path="/studentRegistration" element={<StudentRegistration />} />
          <Route path="/notify" element={<SendNotifications />} />
          <Route path="/adminhome" element={<AdminHome />} />
        </Route>

        {/* Teacher Layout */}
        <Route path="/teacherlayout" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route path="/teacherlayout/teacher/subjects"         element={<Home />} />
          <Route path="/teacherlayout/teacher/getTests"         element={<SubjectTests />} />
          <Route path="/teacherlayout/teacher/generate-test"    element={<ExamForm />} />
          <Route path="/teacherlayout/teacher/student"          element={<StudentHome />} />
          <Route path="/teacherlayout/teacher/subject"          element={<SubjectWiseTests />} />
          <Route path="/teacherlayout/student/getTest"          element={<GiveTest />} />
          <Route path="/teacherlayout/teacher/evaluate-test"    element={<EvaluateTest />} />
          <Route path="/teacherlayout/teacher/student/viewResult"   element={<ViewResult />} />
          <Route path="/teacherlayout/teacher/student/viewAnswers"  element={<ViewAnswers />} />
          <Route path="/teacherlayout/teacher/student/aiOverview"   element={<AiOverview />} />
          {/* Meeting routes */}
          <Route path="/teacherlayout/teacher/meeting"          element={<NotifyMeetingPage />} />
          <Route path="/teacherlayout/teacher/schedule-meeting" element={<ScheduleMeetingPage />} />
        </Route>

        {/* Student Layout */}
        <Route path="/studentlayout" element={<ProtectedRoute><StudentLayout /></ProtectedRoute>}>
          <Route index element={<StudentHome />} />
          <Route path="/studentlayout/student/subjects"    element={<StudentHome />} />
          <Route path="/studentlayout/student/subject"     element={<SubjectWiseTests />} />
          <Route path="/studentlayout/student/getTest"     element={<GiveTest />} />
          <Route path="/studentlayout/student/viewResult"  element={<ViewResult />} />
          <Route path="/studentlayout/student/viewAnswers" element={<ViewAnswers />} />
          <Route path="/studentlayout/student/aiOverview"  element={<AiOverview />} />
          <Route path="/studentlayout/student/upload-answer-sheet" element={<UploadAnswerSheet />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  );
}

export default App;
