# 🌾 KRISHI INTELLI AI
## An Intelligent Farmer Selling, Negotiation & Shared Transport Platform

**Krishi Intelli AI** is a complete, full-stack agricultural technology web application designed for academic evaluation (MCA Capstone Project) and real-world farm market linkages. It directly connects smallholder farmers, wholesale buyers, and commercial transporters to solve the critical challenges of fair price discovery, transparent negotiation, and high freight costs.

---

## 🌟 Key Platform Innovations

1. **Direct Farm Marketplace & Fair Price Discovery**
   - Verified farmers list harvested crops with quality grading (**Grade A Premium, Grade B Standard, Grade C Fair**), expected asking price, and village location.
   - Buyers explore produce without middleman commissions or opaque agent deductions.

2. **SmartKrishi AI Assistant & Negotiation Engine**
   - **Dual-Engine Architecture**: Powered by a built-in, domain-aware **Rule Engine** that runs out-of-the-box with **zero paid API keys needed**.
   - Answers critical farmer queries using real database context:
     - *"Which offer gives me the highest profit?"* — Compares bids after logistics deductions.
     - *"Should I accept this offer or counter higher?"* — Analyzes farmer minimum thresholds and suggests fair counter-prices.
     - *"How much will I earn?"* — Generates clear financial breakdowns.
     - *"Should I sell now or store my crop?"* — Simulates 2-6 month cold storage fees, shrinkage losses, and break-even future prices.
   - **Modular External AI Connector**: Connect Gemini or OpenAI anytime by adding `GEMINI_API_KEY` to `backend/.env`.

3. **Shared Transportation & Pooled Freight (Flagship Feature)**
   - Eliminates empty truck miles and high freight costs for smallholder farmers.
   - Automatically matches farmers whose pickup points and destination points are each within 3 km by Haversine distance, pickup dates are within 3 days, and combined cargo fits an available registered vehicle.
   - Shared requests require actual pickup and destination GPS coordinates. Transporter location is never used for matching.
   - **Proportional Weight Cost Splitting**: A vehicle trip fare (e.g. ₹4,800) is split proportionally based on cargo weight share, saving participating farmers **35% to 50% on transportation fees**!
   - Prevents vehicle overloading and double-booking with live capacity tracking.

4. **Interactive Mandi Profit Calculator**
   - Calculates **Gross Revenue**, **Total Operational Expenses** (Freight + Packaging + Mandi Cess), **Net Profit**, and **Profit Per Unit (₹/kg)**.
   - Directly compares take-home returns across multiple active buyer offers.

5. **In-App Direct Messaging**
   - Real-time conversation threads between farmers and buyers linked to specific crop listings.

---

## 🛠️ Technology Stack

| Layer | Technologies Used |
|---|---|
| **Frontend** | React 18, Vite, JavaScript (ES6+), React Router v6, Tailwind CSS, Lucide React Icons, Axios |
| **Backend** | Node.js, Express.js (REST API), JSON Web Tokens (JWT), BcryptJS, Morgan |
| **Database** | MongoDB Atlas, Mongoose ODM |
| **AI Decision Engine** | Domain-Aware Rule-Based Agricultural Decision Engine + Modular Google Gemini API Integration |

---

## 👥 Demonstration Accounts & Roles

On the first backend startup, Krishi Intelli AI creates linked sample accounts and marketplace records only when all relevant collections are empty. Existing database records are never cleared or modified by the seed process.

| Role | Email Address | Password | Account Persona |
|---|---|---|---|
| **👨‍🌾 Farmer** | `farmer@krishi.com` | `password123` | Ramesh Patil (Baramati, Pune) — 8.5 Acres |
| **👨‍🌾 Farmer** | `suresh@krishi.com` | `password123` | Suresh Deshmukh (Malegaon Budruk, Pune) |
| **👨‍🌾 Farmer** | `meera@krishi.com` | `password123` | Meera Jadhav (Satara) |
| **🏢 Buyer** | `buyer@krishi.com` | `password123` | Amit Traders (Vashi APMC Wholesale Market) |
| **🏢 Buyer** | `greenmart@krishi.com` | `password123` | GreenMart Fresh (Vashi) |
| **🏢 Buyer** | `pune-buyer@krishi.com` | `password123` | Pune Fresh Produce (Pune APMC) |
| **🚚 Transporter** | `transporter@krishi.com` | `password123` | Santosh Jadhav (Kisan Express Logistics) |

All sample accounts use the password shown above. The seed includes linked crop listings, offers and negotiations, transport requests and shared trips, vehicles, and farmer-buyer conversations. AI recommendations and profit estimates are stored with offers. AI assistant chat history, notifications, and admin accounts are not persisted by the current application models.

---

## 🚀 Beginner Quick-Start Guide (Windows PowerShell)

Follow these exact steps to run Krishi Intelli AI on your computer in Visual Studio Code.

### Step 1: Open Project in VS Code
Open Visual Studio Code and open the project directory:
```powershell
# Open the folder in VS Code
cd "C:\Users\Meghana\.gemini\antigravity\scratch\Krishi_Intelli_AI"
code .
```

---

### Step 2: Configure MongoDB Atlas Database

1. Sign up or log in to [MongoDB Atlas](https://cloud.mongodb.com/).
2. Click **Create** and select the **M0 Free Shared Cluster**.
3. Under **Security** ➔ **Database Access**:
   - Create a database user (e.g., username `krishi_user` and password `YourPassword123`).
4. Under **Security** ➔ **Network Access**:
   - Click **Add IP Address** and choose **Allow Access from Anywhere** (`0.0.0.0/0`).
5. Under **Deployment** ➔ **Database**:
   - Click **Connect** ➔ **Drivers** ➔ select **Node.js**.
   - Copy your connection string:
     ```
     mongodb+srv://krishi_user:<password>@cluster0.mongodb.net/krishi_db?retryWrites=true&w=majority
     ```
6. Open `backend/.env` in VS Code and paste your connection string:
   ```env
   PORT=5000
   MONGODB_URI=mongodb+srv://krishi_user:YourPassword123@cluster0.mongodb.net/krishi_db?retryWrites=true&w=majority
   JWT_SECRET=krishi_intelli_super_secret_jwt_key_2026_mca_project
   NODE_ENV=development
   ```

---

### Step 3: Install Dependencies

Open a terminal in the project root (`Krishi_Intelli_AI`) and run:
```powershell
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
cd ..
```

---

### Step 4: Sample Data Initialization

When the backend starts, it automatically adds sample data if all relevant collections are empty. It skips seeding if any relevant records already exist, and never deletes existing data. You can also run the safe seed command manually:
```powershell
cd backend
npm run seed
cd ..
```
The seed command applies the same empty-collection check.

### Step 5: Start the Backend Server

Open a terminal window and run:
```powershell
cd backend
npm run dev
```
*The backend API server will start at: `http://localhost:5000`*
*Health check URL: `http://localhost:5000/api/health`*

---

### Step 6: Start the Frontend Application

Open a **second terminal window** in VS Code and run:
```powershell
cd frontend
npm run dev
```
*The frontend web application will start at: `http://localhost:5173`*

---

### Step 7: Open the Application in Your Browser

Open Google Chrome or any browser and navigate to:
👉 **`http://localhost:5173`**

Click **Sign In** and use the **1-Click Demo Buttons** to experience all three roles!

---

## 🧪 Running Automated Tests

To verify that all mathematical profit formulas, shared freight cost-splitting algorithms, and SmartKrishi AI recommendations pass:
```powershell
cd backend
npm run test:api
```
All unit tests will execute and confirm `100% PASS`.

---

## 📁 Project Directory Structure

```
Krishi_Intelli_AI/
├── package.json                   # Root scripts
├── README.md                      # Complete documentation & setup instructions
├── .gitignore                     # Excludes node_modules and .env files
│
├── backend/                       # Node.js + Express.js REST API
│   ├── package.json
│   ├── .env.example               # Environment template
│   ├── .env                       # Local environment configuration
│   ├── testApi.js                 # Automated unit test suite
│   └── src/
│       ├── config/
│       │   └── db.js              # MongoDB Atlas connection handler
│       ├── models/
│       │   ├── User.js            # Farmer, Buyer, Transporter schema
│       │   ├── Crop.js            # Agricultural crop listings schema
│       │   ├── Offer.js           # Buyer bids & negotiation history
│       │   ├── Vehicle.js         # Commercial transport fleet schema
│       │   ├── TransportBooking.js# Solo & pooled freight bookings
│       │   ├── SharedTransportGroup.js # Pooled freight routes & proportional math
│       │   ├── Conversation.js    # Direct chat threads
│       │   └── Message.js         # Chat messages
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── cropController.js
│       │   ├── offerController.js
│       │   ├── transportController.js
│       │   ├── messageController.js
│       │   ├── aiController.js
│       │   └── analyticsController.js
│       ├── routes/
│       ├── services/
│       │   ├── profitCalculatorService.js  # Gross revenue, net profit, unit margin
│       │   ├── sharedTransportService.js   # Dynamic proportional fare splitting
│       │   └── aiService.js                # SmartKrishi Domain AI Rule Engine
│       ├── middleware/
│       │   ├── auth.js            # JWT verification & role-based authorization
│       │   └── errorHandler.js    # Global error response formatting
│       ├── seed/
│       │   ├── seedData.js        # Realistic Maharashtra agriculture demo dataset
│       │   └── runSeed.js         # Standalone seed executor
│       ├── app.js                 # Express application setup
│       └── server.js              # Server entry point
│
└── frontend/                      # React + Vite Client Application
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── index.html
    └── src/
        ├── index.css              # Tailwind directives & design tokens
        ├── main.jsx
        ├── App.jsx                # React Router & Role Protected Routes
        ├── context/
        │   └── AuthContext.jsx    # Session state & 1-Click Demo Login
        ├── services/
        │   └── api.js             # Axios client with JWT interceptor
        ├── components/
        │   └── common/
        │       ├── Navbar.jsx     # Responsive navbar with role badges
        │       ├── Footer.jsx     # Agricultural portal footer
        │       ├── LoadingSpinner.jsx
        │       ├── EmptyState.jsx
        │       └── ProtectedRoute.jsx
        └── pages/
            ├── LandingPage.jsx    # Hero, benefits, live crops, freight spotlight
            ├── LoginPage.jsx      # Sign in with 1-Click Demo accounts
            ├── RegisterPage.jsx   # Role-based registration tabs
            ├── MarketplacePage.jsx# Search, category filters, Make Offer modal
            ├── SharedTransportHubPage.jsx # Pooled freight hub with live join modal
            ├── AIAssistantPage.jsx# SmartKrishi chatbot & Sell vs Store simulator
            ├── farmer/
            │   ├── FarmerDashboard.jsx
            │   ├── MyCropsPage.jsx
            │   ├── OffersReceivedPage.jsx
            │   ├── ProfitCalculatorPage.jsx
            │   ├── FarmerTransportPage.jsx
            │   ├── FarmerMessagesPage.jsx
            │   └── FarmerProfilePage.jsx
            ├── buyer/
            │   ├── BuyerDashboard.jsx
            │   ├── MyBidsPage.jsx
            │   ├── BuyerMessagesPage.jsx
            │   └── BuyerProfilePage.jsx
            └── transporter/
                ├── TransporterDashboard.jsx
                ├── FleetManagementPage.jsx
                ├── BookingRequestsPage.jsx
                ├── SharedTripsManagementPage.jsx
                └── TransporterProfilePage.jsx
```

---

## 📜 Mathematical Formulas Implemented

### 1. Mandi Profit Formulation:
$$\text{Gross Revenue} = \text{Crop Quantity} \times \text{Selling Price per Unit}$$
$$\text{Total Expenses} = \text{Transportation} + \text{Packaging} + \text{Mandi Fees}$$
$$\text{Net Profit} = \text{Gross Revenue} - \text{Total Expenses}$$
$$\text{Profit Per Unit} = \frac{\text{Net Profit}}{\text{Quantity}}$$

### 2. Proportional Shared Freight Splitting:
$$\text{Total Group Weight} = \sum_{i=1}^{n} \text{Weight}_i$$
$$\text{Farmer}_i \text{ Shared Fare} = \text{Total Trip Fare} \times \left(\frac{\text{Weight}_i}{\text{Total Group Weight}}\right)$$
$$\text{Savings} = \text{Individual Solo Fare} - \text{Shared Allocated Fare}$$

---

## 🎓 Academic Project Declaration
This project is built for **MCA (Master of Computer Applications)** academic evaluation. It demonstrates end-to-end full-stack software engineering, REST API architecture, relational modeling using document databases, domain-aware algorithmic decision support, and role-based access control.
