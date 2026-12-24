import { Component } from '@angular/core';
import { Navbar } from "../../components/navbar/navbar";
import { Hero } from "../../layouts/hero/hero";
import { Features } from "../../layouts/features/features";
import { Requirements } from "../../layouts/requirements/requirements";
import { Footer } from "../../layouts/footer/footer";

@Component({
  imports: [Navbar, Hero, Features, Requirements, Footer],
  selector: 'app-landing',
  styleUrl: './landing.css',
  templateUrl: './landing.html',
})
export class Landing {
}
