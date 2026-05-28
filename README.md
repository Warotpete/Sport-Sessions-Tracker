# 🏅 Athletic Performance Analysis System

A full-stack database application developed for **CPSC 304 – Introduction to Relational Databases** at the University of British Columbia.

This project focuses on **personal athletic performance analysis** for athletes participating in team sports. The application enables users to track training sessions, monitor physical conditions, analyze performance trends, and manage sports-related data through an interactive web interface backed by an Oracle relational database.

---

## 📌 Project Overview

The system is designed for athletes who participate in multiple sports and want to:

* Track game and training performance
* Monitor physical and mental condition
* Analyze long-term trends affecting athletic output
* Manage sessions, teams, sports, and player statistics

Unlike traditional team management systems, this project focuses on **individual self-improvement and performance tracking**.

---

## 🛠️ Tech Stack

### Frontend

* HTML
* CSS
* JavaScript

### Backend

* Node.js
* Express.js

### Database

* Oracle Database

---

## 🗄️ Database Features

The application demonstrates major relational database concepts including:

* CRUD Operations
* Selection Queries
* Projection Queries
* Join Queries
* Aggregation with GROUP BY
* Aggregation with HAVING
* Nested Aggregation
* Division Queries
* Foreign Key Constraints
* Composite Primary Keys
* Dynamic SQL Query Construction

---

## 📂 Main Entities

The database models the following entities:

* **Athlete**
* **TrainingSession**
* **Performance**
* **Sport**
* **Position**
* **Location**
* **DailyConditions**
* **Teams**

The system also includes several relationships such as:

* Participate
* Include
* Forms
* Involve
* OccurAt

---

## ✨ Key Functionalities

### Athlete Management

* Add, update, delete, and view athletes
* Track athlete metrics such as height, weight, and age

### Session Tracking

* Store training and game session data
* Record intensity, duration, and session details

### Performance Analysis

* Track athlete performance statistics per session
* Store ratings and scoring metrics

### Daily Condition Monitoring

* Monitor sleep quality, injuries, and health conditions

### Advanced SQL Analytics

The application supports advanced SQL operations including:

* Dynamic filtering
* Custom projection ordering
* Multi-table joins
* Team/session aggregations
* Division queries for “athletes participating in all sports”

---

## 📊 Example SQL Features

### Selection Query

Dynamically filters athletes using:

* `=`
* `!=`
* `<`
* `>`
* `LIKE`
* `AND / OR`

### Projection Query

Allows users to:

* Select specific columns
* Reorder displayed attributes dynamically

### Division Query

Finds athletes who participated in **every sport** currently stored in the database.

---

## 🧱 Project Structure

```bash
project-root/
│
├── appController.js
├── appService.js
├── server.js
├── setup.sql
├── insert.sql
├── public/
│   ├── index.html
│   ├── css/
│   └── js/
│
├── routes/
├── database/
└── README.md
```

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone <your-repository-link>
cd <project-folder>
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Oracle Database Connection

Update your database credentials inside the configuration file.

Example:

```javascript
user: "your_username",
password: "your_password",
connectString: "your_oracle_connection"
```

---

### 4. Run SQL Setup Scripts

Execute:

```sql
setup.sql
insert.sql
```

to create and populate the database.

---

### 5. Start the Server

```bash
node server.js
```

or

```bash
npm start
```

---

## 🧪 Implemented Queries

| Query Type         | Description                          |
| ------------------ | ------------------------------------ |
| Insert             | Add new Daily Conditions             |
| Update             | Modify Daily Conditions              |
| Delete             | Remove Athletes                      |
| Selection          | Dynamic athlete filtering            |
| Projection         | User-selected attributes             |
| Join               | Athlete-session-sport relationships  |
| Aggregation        | Team statistics                      |
| HAVING             | Locations with multiple sessions     |
| Nested Aggregation | Athletes above average participation |
| Division           | Athletes participating in all sports |

---

## 👥 Team Members

| Name                  | Role                                      |
| --------------------- | ----------------------------------------- |
| Pete Tharanamai       | Backend, SQL Queries, Frontend Structure  |
| Can Kirli             | API Design, SQL Operations                |
| Thanathorn Buacharoen | Backend Integration, Validation, Frontend |

---

## 📚 Academic Context

This project was developed as part of:

**CPSC 304 – Introduction to Relational Databases**
University of British Columbia

