import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChangeUserRole } from './change-user-role';

describe('ChangeUserRole', () => {
  let component: ChangeUserRole;
  let fixture: ComponentFixture<ChangeUserRole>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChangeUserRole],
      providers: [provideHttpClientTesting()]
    })
      .compileComponents();

    fixture = TestBed.createComponent(ChangeUserRole);
    component = fixture.componentInstance;
    TestBed.tick();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('removes an account by username', async () => {
    const http = TestBed.inject(HttpTestingController);
    const done = component.remove({ userName: 'jane', roles: ['Matron'] });
    const request = http.expectOne(r => r.url.endsWith('/user/jane'));
    expect(request.request.method).toBe('DELETE');
    request.flush('User deleted');
    await done;
    expect(component.message()).toBe('jane has been removed.');
  });

  it('will not remove an account whose username the URL cannot carry', async () => {
    await component.remove({ userName: 'a/b', roles: ['Matron'] });
    TestBed.inject(HttpTestingController).expectNone(r => r.method === 'DELETE');
  });

  it('does not offer Student for a special user', async () => {
    TestBed.inject(HttpTestingController).expectOne(r => r.url.endsWith('/roles')).flush(['Admin', 'Student']);
    await new Promise(resolve => setTimeout(resolve));
    expect(component.specialRoles()).toEqual(['Admin']);
  });
});
