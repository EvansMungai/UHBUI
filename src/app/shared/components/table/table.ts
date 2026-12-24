import { Component, computed, input, linkedSignal } from '@angular/core';
import { TableColumn } from '../../../core/interfaces/Table';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-table',
  styleUrl: './table.css',
  templateUrl: './table.html',
})
export class Table<T extends object> {
  readonly data = input<T[]>([]);
  readonly columns = input<TableColumn<T>[]>([]);
  readonly emptyMessage = input('No data found');
  tableStyles = input<string>('w-full text-xs sm:text-sm dark:text-white text-left rtl:text-right');
  headingStyles = input<string>('bg-canvas text-ink dark:bg-white/5 dark:text-white');
  bodyStyles = input<string>('border-t border-ink/10 dark:border-white/10');

  showActionColumn = input<boolean>(false);
  actionColumnRoute = input<string>('');
  actionColumnId = input<keyof T>('id' as keyof T);

  pageSize = input<number>(5);
  totalPages = computed(() => {
    const totalRecords = this.data().length;
    const size = this.pageSize();

    return size > 0 ? Math.ceil(totalRecords / size) : 0;
  });
  // Stays on the same page across reloads, unless the list shrank beneath it.
  currentPage = linkedSignal<number, number>({
    source: () => this.totalPages(),
    computation: (total, previous) => Math.min(previous?.value ?? 1, Math.max(total, 1)),
  });
  paginatedData = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    const end = start + this.pageSize();

    return this.data().slice(start, end);
  })
  startRecord = computed(() => {
    if (this.data().length === 0) {
      return 0;
    }

    return (this.currentPage() - 1) * this.pageSize() + 1;
  });

  endRecord = computed(() => {
    return Math.min(
      this.currentPage() * this.pageSize(),
      this.data().length
    );
  });

  previousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update(page => page - 1);
    }
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(page => page + 1);
    }
  }
}
