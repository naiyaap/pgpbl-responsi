
export interface Event {
    id: string;
    title: string;
    category: string;
    description: string;

    date: string;
    time: string;

    location: string;
    latitude: number;
    longitude: number;

    capacity: number;

    createdBy: string;
    createdAt: number;
}
