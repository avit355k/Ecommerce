
import toast from "react-hot-toast";
import "./toast.css";

export const showSuccess = (message) => {
    toast.success(message, {
        duration: 3000,
        className: "custom-toast success-toast",
    });
};

export const showError = (message) => {
    toast.error(message, {
        duration: 4000,
        className: "custom-toast error-toast",
    });
};

export const showWarning =(message) => {
    toast(message, {
        duration: 4000,
        className: "custom-toast warning-toast",
    });
}

export const showInfo = (message) => {
    toast(message, {
        duration: 4000,
        className: "custom-toast info-toast",
    });
}