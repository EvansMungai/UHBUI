import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Breadcrumb } from "../../components/breadcrumb/breadcrumb";
import { Menu } from '../../components/menu/menu';
import { MENU_CONFIGS, NavigationSection } from '../../../core/interfaces/Menu';
import { ThemeToggle } from "../../components/theme-toggle/theme-toggle";
import { ActivatedRoute, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/services/auth';
import { ChatWidget } from '../../components/ChatWidget/chat-widget';

@Component({
  imports: [Breadcrumb, Menu, ThemeToggle, RouterOutlet, RouterLink, ChatWidget],
  selector: 'app-web-part',
  styleUrl: './web-part.css',
  templateUrl: './web-part.html',
  host: {
    '(document:keydown.escape)': 'closeMobileMenu()',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class WebPart {
  mobileMenuOpen = signal<boolean>(false);
  private account = viewChild<ElementRef<HTMLDetailsElement>>('account');

  private readonly route = inject(ActivatedRoute);
  private authService = inject(AuthService);
  readonly menuKey = this.route.snapshot.data['menu'] as string;
  readonly homeLink = `/uhb/${this.menuKey}`;
  readonly menuSections: NavigationSection[] = MENU_CONFIGS[this.menuKey]?.menuSections ?? [];
  readonly dropdownMenuSections: NavigationSection[] = MENU_CONFIGS[this.menuKey]?.dropdownMenuSections ?? [];

  closeAccountMenu(restoreFocus = false): void {
    const menu = this.account()?.nativeElement;
    if (!menu) return;
    menu.open = false;
    if (restoreFocus) menu.querySelector('summary')?.focus();
  }

  onDocumentClick(event: Event): void {
    if (!this.account()?.nativeElement.contains(event.target as Node)) this.closeAccountMenu();
  }

  // A plain fragment link would resolve against <base href="/"> and leave the page.
  skipToContent(event: Event): void {
    event.preventDefault();
    document.getElementById('main-content')?.focus();
  }

  onLogOut(): void {
    this.authService.logout();
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update(open => !open)
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }
}
