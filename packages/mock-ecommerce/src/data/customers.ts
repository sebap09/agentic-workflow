import type { Customer } from './types.js';

export const customers: Customer[] = [
  { id: 1, prefix: 'Pani', firstName: 'Anna', surname: 'Kowalska', email: 'anna.kowalska@example.com', phone: '500 123 456' },
  { id: 2, prefix: 'Pan', firstName: 'Piotr', surname: 'Nowak', email: 'piotr.nowak@example.com', phone: '501 222 333' },
  { id: 3, prefix: 'Pani', firstName: 'Magdalena', surname: 'Wiśniewska', email: 'magdalena.wisniewska@example.com', phone: '502 987 654' },
  { id: 4, prefix: 'Pan', firstName: 'Tomasz', surname: 'Zieliński', email: 'tomasz.zielinski@example.com', phone: '503 456 789' },
];
