import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, timeout } from 'rxjs';
import { HostelData, RoomData } from '../models/hostel';
import { environment } from '../../../environments/environment';
import { REQUEST_TIMEOUT_MS } from '../utils/application-status';

// Saves answer with plain sentences, so the body is read as text.
const TEXT = { responseType: 'text' } as const;

@Service()
export class Resources {
    private http = inject(HttpClient);

    createHostel(data: HostelData): Observable<string> {
        return this.send(this.http.post(this.url('hostel'), this.hostelBody(data), TEXT));
    }
    updateHostel(data: HostelData): Observable<string> {
        return this.send(this.http.put(this.url('hostel', data.hostelNo), this.hostelBody(data), TEXT));
    }
    removeHostel(hostelNo: string): Observable<string> {
        return this.send(this.http.delete(this.url('hostel', hostelNo), TEXT));
    }
    createRoom(data: RoomData): Observable<string> {
        return this.send(this.http.post(this.url('room'), data, TEXT));
    }
    moveRoom(data: RoomData): Observable<string> {
        return this.send(this.http.put(this.url('room', data.roomNo), data, TEXT));
    }
    removeRoom(roomNo: string): Observable<string> {
        return this.send(this.http.delete(this.url('room', roomNo), TEXT));
    }
    assignRole(userName: string, role: string): Observable<string> {
        return this.send(this.http.put(this.url('user-role', userName), null, { ...TEXT, params: { role } }));
    }

    createSpecialUser(userName: string, password: string, role: string): Observable<string> {
        return this.send(this.http.post(this.url('control'), { user: { userName, password }, role }, TEXT));
    }
    removeUser(userName: string): Observable<string> {
        return this.send(this.http.delete(this.url('user', userName), TEXT));
    }

    // The API stores capacity as text and rejects a number.
    private hostelBody(data: HostelData) {
        return { ...data, capacity: String(data.capacity) };
    }
    private url(path: string, id?: string) {
        return `${environment.apiUrl}/${path}${id === undefined ? '' : `/${encodeURIComponent(id)}`}`;
    }
    private send(request: Observable<string>) {
        return request.pipe(timeout(REQUEST_TIMEOUT_MS));
    }
}
