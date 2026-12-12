import toast from 'react-hot-toast';

export const swissToast = {
  success: (msg) => toast.success(msg),
  error: (msg) => toast.error(msg),
  info: (msg) => toast(msg),
};

export default swissToast;
