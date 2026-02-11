# PeerTutor Full Stack Setup

## Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- npm or yarn

## Backend Setup

### 1. Install Backend Dependencies
```bash
cd backend
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the `backend` folder (copy from `.env.example`):
```
MONGODB_URI=mongodb://localhost:27017/peertutor
JWT_SECRET=your_secure_jwt_secret_key
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

**For MongoDB Atlas** (cloud):
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/peertutor?retryWrites=true&w=majority
```

### 3. Start Backend Server
```bash
npm run dev
```
Backend will run on `http://localhost:5000`

## Frontend Setup

### 1. Install Frontend Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
The `.env.local` file is already created with:
```
VITE_API_URL=http://localhost:5000/api
```

### 3. Start Frontend Development Server
```bash
npm run dev
```
Frontend will run on `http://localhost:5173`

## How It Works

### Login Flow
1. User enters email and password on `/login`
2. Frontend sends request to `POST /api/auth/login`
3. Backend verifies credentials and returns JWT token
4. Token is stored in `localStorage` and user is redirected to `/dashboard`

### Signup Flow
1. User fills out name, email, password, and user type (student/tutor/both)
2. Frontend sends request to `POST /api/auth/signup`
3. Backend creates user and returns JWT token
4. Token is stored and user is redirected to `/dashboard`

### API Endpoints

**POST /api/auth/signup**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "userType": "student" // or "tutor" or "both"
}
```

**POST /api/auth/login**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**GET /api/auth/me** (requires token)
- Headers: `Authorization: Bearer <token>`

## Running Both Together

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

Then open `http://localhost:5173` in your browser.

## Testing Locally

1. Go to `http://localhost:5173/signup`
2. Create a new account
3. You'll be redirected to `/dashboard`
4. Token is stored in browser's localStorage
5. Logout and test login with the same credentials

## MongoDB Setup (if using local)

For Windows with MongoDB installed:
```bash
mongod
```

Then verify connection:
```bash
mongo
```

## Troubleshooting

**Port 5000 already in use:**
```bash
cd backend
# Update PORT in .env to 5001 or kill the process
```

**CORS errors:**
- Ensure `CORS_ORIGIN` in backend `.env` matches frontend URL
- Default: `http://localhost:5173`

**MongoDB connection failed:**
- Ensure MongoDB is running
- Check connection string in `.env`
- For Atlas, whitelist your IP in connection settings
