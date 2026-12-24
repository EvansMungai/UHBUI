export interface TableColumn<T> {
    key: keyof T
    label: string
    /** Renders the value as a status badge. */
    status?: boolean
}