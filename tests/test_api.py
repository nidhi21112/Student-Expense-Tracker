import tempfile
import unittest
from pathlib import Path
from app import create_app

class ApiTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / "test.db"
        self.client = create_app(self.path).test_client()

    def add(self, title="Lunch", amount="250", category="Food", date="2026-12-19", **extra):
        return self.client.post("/api/expenses", json=dict(title=title, amount=amount, category=category, date=date, **extra))

    def totals(self):
        return self.client.get("/api/expenses").json["summary"]

    def budget(self):
        return self.client.get("/api/budget?month=2026-12").json

    def test_pdf_workflow(self):
        self.assertEqual(self.client.put("/api/budget", json={"amount":"5000"}).status_code, 200)
        ids = {}
        for title, amount, category in [("Lunch","250","Food"),("Bus Pass","800","Travel"),
            ("Movie","350","Entertainment"),("Groceries","1200","Food"),("Internet","700","Bills")]:
            response = self.add(title, amount, category)
            self.assertEqual(response.status_code, 201)
            ids[title] = response.json["expense"]["id"]
        self.assertEqual(self.totals(), {"totalPaise":330000,"count":5,"byCategory":
            {"Food":145000,"Travel":80000,"Entertainment":35000,"Bills":70000}})
        self.assertEqual(self.budget()["budgetPaise"]-self.budget()["spentPaise"], 170000)
        response = self.client.put("/api/expenses/"+ids["Lunch"], json=dict(
            title="Lunch", amount="300", category="Food", date="2026-12-19"))
        self.assertEqual(response.json["id"], ids["Lunch"])
        self.assertEqual((self.totals()["totalPaise"],self.totals()["count"]), (335000,5))
        self.assertEqual(self.client.delete("/api/expenses/"+ids["Movie"]).status_code,200)
        self.assertEqual((self.totals()["totalPaise"],self.totals()["count"]), (300000,4))
        self.assertEqual(self.add("Purchase","3000","Shopping").status_code,201)
        self.assertEqual(self.budget()["budgetPaise"]-self.budget()["spentPaise"], -100000)
        self.assertEqual(self.totals()["count"],5)

    def test_empty(self):
        self.assertEqual(self.totals(), {"totalPaise":0,"count":0,"byCategory":{}})
        self.assertEqual(self.client.get("/api/expenses").json["expenses"], [])

    def test_invalid_expenses(self):
        for kwargs in [{"title":"   "},{"amount":"0"},{"amount":"-2"},{"amount":"1.234"},
                       {"amount":"NaN"},{"amount":True},{"date":"2026-02-30"},{"category":"Rent"}]:
            with self.subTest(kwargs=kwargs):
                self.assertEqual(self.add(**kwargs).status_code,400)
        self.assertEqual(self.totals()["count"],0)

    def test_duplicates(self):
        self.assertEqual(self.add().status_code,201)
        self.assertEqual(self.add(" lunch ").json, {"status":"duplicate"})
        self.assertEqual(self.totals()["count"],1)
        self.assertEqual(self.add(allowDuplicate=True).status_code,201)
        self.assertEqual(self.totals()["count"],2)

    def test_decimal(self):
        self.add("A","0.10")
        self.add("B","0.20")
        self.assertEqual(self.totals()["totalPaise"],30)

    def test_filters_sort_and_summary(self):
        self.add("Lunch","250","Food","2026-12-01")
        self.add("Lunch special","300","Food","2026-12-20")
        self.add("Bus","20","Travel","2026-12-21")
        self.assertEqual([e["title"] for e in self.client.get("/api/expenses").json["expenses"]],
                         ["Bus","Lunch special","Lunch"])
        result = self.client.get("/api/expenses?q=LUNCH&category=Food&from=2026-12-10&to=2026-12-20").json
        self.assertEqual(result["summary"]["totalPaise"],30000)
        self.assertEqual([e["title"] for e in result["expenses"]], ["Lunch special"])
        self.assertEqual(self.client.get("/api/expenses?from=2026-12-20&to=2026-12-01").status_code,400)
        self.assertEqual(self.client.get("/api/expenses?q=%25").json["summary"]["count"],0)

    def test_budget_scope_and_reduction(self):
        self.add("Old","1000",date="2026-11-30")
        self.add("Current","600")
        self.assertEqual(self.client.put("/api/budget",json={"amount":"500"}).status_code,200)
        self.assertEqual(self.budget(),{"month":"2026-12","budgetPaise":50000,"spentPaise":60000})
        self.assertEqual(self.client.put("/api/budget",json={"amount":"0"}).status_code,400)
        self.assertEqual(self.client.get("/api/budget?month=2026-13").status_code,400)

    def test_persistence(self):
        self.add()
        self.client.put("/api/budget",json={"amount":"900"})
        self.client = create_app(self.path).test_client()
        self.assertEqual(self.totals()["count"],1)
        self.assertEqual(self.budget()["budgetPaise"],90000)

    def test_missing_and_malformed(self):
        self.assertEqual(self.client.delete("/api/expenses/no-id").status_code,404)
        self.assertEqual(self.client.put("/api/expenses/no-id",json=dict(title="A",amount="2",category="Food",date="2026-12-19")).status_code,404)
        self.assertEqual(self.client.post("/api/expenses",data="oops").status_code,400)

if __name__ == "__main__":
    unittest.main()
