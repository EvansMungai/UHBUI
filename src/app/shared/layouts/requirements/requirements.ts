import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-requirements',
  styleUrl: './requirements.css',
  templateUrl: './requirements.html',
})
export class Requirements {
  readonly items = [
    { title: 'Registration number', hint: 'Your student registration number.' },
    { title: 'Preferred hostel', hint: 'The hostel you would like to be placed in.' },
    { title: 'Disability and access needs', hint: 'Tell the university if you need an adapted room.' },
    { title: 'Previous accommodation', hint: 'Whether you have stayed in a hostel before, and when.' },
    { title: 'Sponsorship', hint: 'Your sponsor, if an organisation recognised by the university supports you.' },
    { title: 'HELB and bursaries', hint: 'Whether you receive HELB or a bursary, and the amounts.' },
    { title: 'Work-study and special exams', hint: 'Any work-study benefits, or special exams taken on financial grounds.' },
    { title: 'Reasons for consideration', hint: 'Anything you want the reviewers to take into account.' }
  ];
}
