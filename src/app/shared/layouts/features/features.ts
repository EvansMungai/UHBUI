import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-features',
  styleUrl: './features.css',
  templateUrl: './features.html',
})
export class Features {
  readonly steps = [
    {
      n: 1,
      who: 'You',
      title: 'Apply online',
      body: 'Fill in one application: your registration number, preferred hostel and the details the university asks for.'
    },
    {
      n: 2,
      who: 'Housekeeper',
      title: 'Your application is reviewed',
      body: 'A housekeeper goes through your application and updates its status as they work.'
    },
    {
      n: 3,
      who: 'Matron',
      title: 'Your room is allocated',
      body: 'A matron assigns your room. Once it is allocated, your accommodation details appear in your account.'
    }
  ];
}
