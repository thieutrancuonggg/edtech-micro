declare module 'react-hot-toast' {
  import { FC, ReactNode, CSSProperties } from 'react';

  interface ToasterProps {
    position?: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
    reverseOrder?: boolean;
    gutter?: number;
    containerClassName?: string;
    containerStyle?: CSSProperties;
    toastOptions?: DefaultToastOptions;
  }

  interface DefaultToastOptions {
    duration?: number;
    style?: CSSProperties;
    className?: string;
  }

  interface Toast {
    id: string;
    type: 'success' | 'error' | 'loading' | 'blank' | 'custom';
    message: string | ReactNode;
  }

  export const Toaster: FC<ToasterProps>;

  interface ToastFunction {
    (message: string, options?: DefaultToastOptions): string;
    success(message: string, options?: DefaultToastOptions): string;
    error(message: string, options?: DefaultToastOptions): string;
    loading(message: string, options?: DefaultToastOptions): string;
    dismiss(toastId?: string): void;
    remove(toastId?: string): void;
    promise<T>(
      promise: Promise<T>,
      msgs: {
        loading: string;
        success: string | ((data: T) => string);
        error: string | ((err: any) => string);
      },
      opts?: DefaultToastOptions
    ): Promise<T>;
  }

  const toast: ToastFunction;
  export default toast;
}
