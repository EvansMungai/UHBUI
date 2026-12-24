import { HttpErrorResponse } from "@angular/common/http";

export interface ErrorInterface {
    message: string,
    detail: string
}
export function extractErrorMessage(err: any): ErrorInterface | any {
    if (err instanceof HttpErrorResponse) {
        if (err.status === 0) {
            return { message: 'Cannot reach the server', detail: 'Check your internet connection and try again.' }
        }
        return { message: err.error?.message, detail: err.error?.detail }
    } else {
        return err
    }
}