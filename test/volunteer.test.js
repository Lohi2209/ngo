const request = require('supertest');
const app = require('../app');
const Volunteer = require('../models/volunteer');
const mongoose = require('mongoose');

describe('Volunteer Registration', () => {
    beforeAll(async () => {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ngo_test');
    });

    afterAll(async () => {
        await mongoose.connection.close();
    });

    afterEach(async () => {
        await Volunteer.deleteMany();
    });

    test('should create a new volunteer', async () => {
        const response = await request(app)
            .post('/volunteers')
            .send({
                name: 'John Doe',
                email: 'john@example.com',
                phone: '1234567890',
                skills: ['coding', 'teaching'],
                availability: 'weekends'
            });
        expect(response.statusCode).toBe(201);
        expect(response.body.name).toBe('John Doe');
    });

    test('should get all volunteers', async () => {
        await Volunteer.create({
            name: 'Test User',
            email: 'test@example.com',
            phone: '1234567890',
            skills: ['testing'],
            availability: 'weekdays'
        });

        const response = await request(app)
            .get('/volunteers/api/volunteers');
        
        expect(response.statusCode).toBe(200);
        expect(Array.isArray(response.body)).toBeTruthy();
    });

    test('should delete a volunteer', async () => {
        const volunteer = await Volunteer.create({
            name: 'Delete Test',
            email: 'delete@example.com',
            phone: '1234567890',
            skills: ['testing'],
            availability: 'weekdays'
        });

        const response = await request(app)
            .delete(`/volunteers/${volunteer._id}`);
        expect(response.statusCode).toBe(200);
    });
});