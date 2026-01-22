export type UserRole = 'CUSTOMER' | 'HOSPITAL' | 'COMPANY';

export type BedType = 'ICU' | 'GENERAL' | 'EMERGENCY' | 'OXYGEN' | 'VENTILATOR';

export interface User {
    id: string;
    email: string;
    role: UserRole;
    name?: string;
}

export interface BedUpdate {
    hospitalId: string;
    type: BedType;
    count: number;
}
