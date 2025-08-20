import React, { useState, useEffect } from "react";
import axios from "axios";
import baseUrl from "../../baseUrl";

function Home() {
  const [investors, setInvestors] = useState([]);
  const [startups, setStartups] = useState([]);
  const [matches, setMatches] = useState([]);
  const [activeTab, setActiveTab] = useState("investors");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      await axios.post(`${baseUrl}seed`); // seed sample data
      const inv = await axios.get(`${baseUrl}investors`);
      const st = await axios.get(`${baseUrl}startups`);
      setInvestors(inv.data || []);
      setStartups(st.data || []);
    };
    fetchData();
  }, []);

  // Fetch matches when selected changes
  useEffect(() => {
    const fetchMatches = async () => {
      if (!selected) return;
      setLoading(true);
      try {
        if (activeTab === "investors") {
          const res = await axios.get(
            `${baseUrl}match/investor/${selected._id}`
          );
          const unique = res.data.filter(
            (item, index, self) =>
              index === self.findIndex((t) => t.startup === item.startup)
          );
          setMatches(unique);
        } else {
          const res = await axios.get(
            `${baseUrl}match/startup/${selected._id}`
          );
          const unique = res.data.filter(
            (item, index, self) =>
              index === self.findIndex((t) => t.investor === item.investor)
          );
          setMatches(unique);
        }
      } catch (err) {
        console.error("Error fetching matches", err);
        setMatches([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMatches();
  }, [selected, activeTab]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-blue-600 p-4 text-white font-bold text-xl shadow-md">
        Investor–Startup Matching
      </nav>

      <div className="flex flex-col md:flex-row">
        {/* Sidebar */}
        <aside className="w-full md:w-1/3 bg-white border-r md:h-screen p-4">
          <div className="flex mb-4">
            <button
              className={`flex-1 p-2 ${
                activeTab === "investors"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200"
              }`}
              onClick={() => {
                setActiveTab("investors");
                setSelected(null);
                setMatches([]);
              }}
            >
              Investors
            </button>
            <button
              className={`flex-1 p-2 ${
                activeTab === "startups"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200"
              }`}
              onClick={() => {
                setActiveTab("startups");
                setSelected(null);
                setMatches([]);
              }}
            >
              Startups
            </button>
          </div>

          {/* List of Investors or Startups */}
          <ul className="space-y-2 overflow-y-auto max-h-96 md:max-h-[calc(100vh-150px)]">
            {(activeTab === "investors" ? investors : startups).map((item) => (
              <li
                key={item._id}
                onClick={() => setSelected(item)}
                className={`p-3 rounded cursor-pointer border ${
                  selected?._id === item._id
                    ? "bg-blue-600 text-white border-indigo-600 transition-colors duration-200"
                    : "hover:bg-gray-100"
                }`}
              >
                <h3 className="font-bold">{item.name}</h3>
                <p
                  className={`text-sm ${
                    selected?._id === item._id
                      ? "text-indigo-100"
                      : "text-gray-500"
                  }`}
                >
                  {activeTab === "investors"
                    ? item.focusIndustry
                    : item.industry}
                  • {item.stage}
                </p>
              </li>
            ))}
          </ul>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {loading ? (
            <div className="text-center mt-20 text-indigo-600">
              <svg
                className="animate-spin h-8 w-8 mx-auto mb-2 text-indigo-600"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8z"
                ></path>
              </svg>
              Loading matches...
            </div>
          ) : selected ? (
            <div>
              <h2 className="text-2xl font-bold mb-4">
                Recommendations for {selected.name}
              </h2>
              <div className="overflow-x-auto">
                <table className="table-auto border-collapse border w-full">
  <thead>
    <tr className="bg-gray-200">
      <th className="p-3">Name</th>
      <th className="p-3">Industry</th>
      <th className="p-3">Stage</th>
      <th className="p-3">Reason</th>
    </tr>
  </thead>
  <tbody>
    {matches.map((match, idx) => (
      <tr key={idx} className="border-b hover:bg-gray-50">
        <td className="p-3">
          {/* if it’s investor match */}
          {match.investor || match.startup}
        </td>
        <td className="p-3">
          {activeTab === "investors"
            ? startups.find(s => s.name === match.startup)?.industry
            : investors.find(i => i.name === match.investor)?.focusIndustry}
        </td>
        <td className="p-3">
          {activeTab === "investors"
            ? startups.find(s => s.name === match.startup)?.stage
            : investors.find(i => i.name === match.investor)?.stage}
        </td>
        <td className="p-3">{match.reason}</td>
      </tr>
    ))}
  </tbody>
</table>

              </div>
            </div>
          ) : (
            <div className="text-gray-500 text-center mt-20 italic">
              Select an investor or startup to see matches.
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default Home;
