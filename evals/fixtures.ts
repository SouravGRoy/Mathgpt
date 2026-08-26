export type Fixture = {
    id: string;
    topic: string;
    input: string;
    expectedAnswer: string;
};

export const FIXTURES: Fixture[] = [
    { id: 'A1', topic: 'Algebra', input: 'Solve x^2 - 5x + 6 = 0', expectedAnswer: 'x = 2 or x = 3' },
    { id: 'A2', topic: 'Algebra', input: 'Factor x^2 - 4', expectedAnswer: '(x-2)(x+2)' },
    { id: 'A3', topic: 'Algebra', input: 'Solve system: x+y=3, x-y=1', expectedAnswer: 'x=2, y=1' },
    { id: 'C1', topic: 'Calculus', input: 'Differentiate x^2', expectedAnswer: '2x' },
    { id: 'C2', topic: 'Calculus', input: 'Integrate 2x dx', expectedAnswer: 'x^2 + C' },
    { id: 'S1', topic: 'Statistics', input: 'Z-score for x=110 mean=100 sd=5', expectedAnswer: '2' },
    { id: 'L1', topic: 'Linear Algebra', input: 'Determinant of [[1,2],[3,4]]', expectedAnswer: '-2' }
];
