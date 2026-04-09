
import { useRef, forwardRef, useImperativeHandle } from "react";
import axios from "axios";
import "../css/uploadopt.css";

const UploadOption = forwardRef(({ type, onUploadSuccess }, ref) => {
  const fileInputRef = useRef(null);

  useImperativeHandle(ref, () => ({
    openPicker() {

      fileInputRef.current.click();
    },
  }));



  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    console.log("Sending:", {
      option: type,
      file: file.name
    });


    // 🔹 Send filename to parent (Container)
    // if (onUploadSuccess) {
    //   onUploadSuccess(file.name);
    // }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("option", type);
    formData.append("problem_detail", `Uploaded ${type} file`);

    try {
      const res = await axios.post(
        "http://127.0.0.1:8000/api/upload-option",
        formData
      );

      console.log("Backend response:", res.data);

      // ✅ Success alert
      if (onUploadSuccess) {
        const parsedData = res?.data?.data || [];
        const summary = res?.data?.data_summary || "";
        onUploadSuccess(file.name, parsedData, summary);
      }
      alert("File uploaded successfully!");
    } catch (err) {
      console.error("Upload error:", err);
      let detail = err.response?.data?.detail || err.message;
      if (typeof detail === 'object') {
        detail = JSON.stringify(detail, null, 2);
      }
      alert(`Upload failed: ${detail}`);
    } finally {
      fileInputRef.current.value = null;
    }
  };




  return (
    <>
      <button
        className="upload-option-btn icon-btn"
        onClick={() => {
          fileInputRef.current.click();
        }}>
        +
      </button>

      <input
        type="file"
        accept={
          type === "CSV"
            ? ".csv"
            : type === "EXCEL"
              ? ".xlsx,.xls"
              : type === "JSON"
                ? ".json"
                : "*"
        }
        ref={fileInputRef}
        style={{ display: "none" }}
        onChange={handleFileChange}
      />
    </>
  );
});

export default UploadOption;



