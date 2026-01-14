# Kiosk CMS System

### Prerequisites
- Python (You may want to use a virtual environment)
- PostgreSQL
- NodeJS (I use npm to manage the packages, you can replace that with an alternative like yarn)

## Backend

1. Open a terminal in the backend folder and run the following commands:
```bash
pip install -r requirements.txt
psql -f database_schema.sql
psql -f test_data.sql
```
This will install all the python requirements and set up a database with some test data.
At the end of the each `psql` command, if you do not have a user set up, you may need to add `-U postgres`

2. Alter the `database.ini` template and replace with your PostgreSQL details:
```ini
[postgresql]
host=localhost
user=postgres
password=yourpassword
database=kiosk_db
```

3. (Optional) Create a .env file from the .env.example template and replace the values as needed
```env
API_HOST=0.0.0.0
API_PORT=8000
```

4. Run the server:
```bash
python main.py
```


## CMS

1. Open a terminal in the cms folder and run the following commands:
```bash
npm install
```

2. (Optional) Create a .env file from the .env.example template and replace the values as needed
```env
VITE_API_URL=http://localhost:8000
```

3. Run the CMS
```bash
npm run dev
```

4. Access the website by visiting http://localhost:3000 (This is the default, it should notify you if it is different)

5. You can login using the credentials in the test data
Email = `admin@test.com`
Password = `admin123`


## Kiosk

1. Open a terminal in the kiosk folder and run the following commands:
```bash
npm install
```

2. (Optional) Create a .env file from the .env.example template and replace the values as needed
```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
```

3. Run the CMS
```bash
npm run dev
```

4. Access the website by visiting http://localhost:3000 (This is the default, it should notify you if it is different)

5. You can add `/?id=2` to the end of the url to access the other kiosks, replacing the number with the kiosk's id e.g. `http://localhost:3000/?id=2`



# Tech stack and reasoning

- FastAPI for its performance, compatibility with React and ease of learning and use
- PostgreSQL because it is a robust relational database
- React for its large ecosystem but mainly because it is what I am familiar with


# Video walkthrough

`https://drive.google.com/file/d/1pXBKBbxnVd63i8I8958zrlIPgPMDUxw_/view?usp=drivesdk`

Please use the link above to view the video walkthrough