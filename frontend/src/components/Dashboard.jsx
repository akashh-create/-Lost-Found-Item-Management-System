import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";

const API = import.meta.env.VITE_API_URL;

const emptyForm = {
  itemName: "",
  description: "",
  type: "Lost",
  location: "",
  contactInfo: "",
  date: "",
};

function formatDateForInput(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().split("T")[0];
}

function parseToken(token) {
  try {
    return JSON.parse(atob(token.split(".")[1]));
  } catch {
    return null;
  }
}

function Dashboard() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editItem, setEditItem] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const tokenPayload = token ? parseToken(token) : null;
  const userName = tokenPayload?.name || "User";
  const currentUserId = tokenPayload?.id || "";
  const headers = { Authorization: `Bearer ${token}` };

  const handleAuthFailure = () => {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  const fetchItems = async () => {
    try {
      const response = await axios.get(`${API}/api/items`, { headers });
      setItems(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Unable to load items");
      if (requestError.response?.status === 401) {
        handleAuthFailure();
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    if (!tokenPayload?.id) {
      localStorage.removeItem("token");
      navigate("/login", { replace: true });
      return;
    }

    const loadItems = async () => {
      try {
        const response = await axios.get(`${API}/api/items`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setItems(response.data);
      } catch (requestError) {
        setError(requestError.response?.data?.error || "Unable to load items");
        if (requestError.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/login", { replace: true });
        }
      } finally {
        setLoading(false);
      }
    };

    loadItems();
  }, [navigate, token, tokenPayload?.id]);

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleAdd = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      await axios.post(`${API}/api/items`, form, { headers });
      setSuccess("Alert published successfully.");
      setForm(emptyForm);
      setActiveTab("all");
      await fetchItems();
      setTimeout(() => setSuccess(""), 3000);
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Failed to add item");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this item?")) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await axios.delete(`${API}/api/items/${id}`, { headers });
      setSuccess("Entry removed successfully.");
      await fetchItems();
      setTimeout(() => setSuccess(""), 2500);
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Delete failed");
    }
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    try {
      await axios.put(
        `${API}/api/items/${editItem._id}`,
        {
          itemName: editItem.itemName,
          description: editItem.description,
          type: editItem.type,
          location: editItem.location,
          contactInfo: editItem.contactInfo,
          date: editItem.date,
        },
        { headers }
      );

      setSuccess("Entry updated successfully.");
      setEditItem(null);
      await fetchItems();
      setTimeout(() => setSuccess(""), 2500);
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Update failed");
    }
  };

  const handleSearch = async () => {
    setError("");

    if (!search.trim()) {
      fetchItems();
      return;
    }

    try {
      const response = await axios.get(
        `${API}/api/items/search?name=${encodeURIComponent(search.trim())}`,
        { headers }
      );
      setItems(response.data);
    } catch {
      setError("Search failed");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  const filteredItems =
    activeTab === "all"
      ? items
      : items.filter((item) => item.type === (activeTab === "lost" ? "Lost" : "Found"));

  return (
    <div className="dashboard">
      <nav className="navbar">
        <div className="nav-brand">Campus Recovery Hub</div>
        <div className="nav-right">
          <span className="nav-user">Hi, {userName}</span>
          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </nav>

      <div className="dash-body">
        <div className="hero-strip">
          <div>
            <p className="eyebrow">Student support console</p>
            <h1>Track missing belongings and verified pickup updates.</h1>
          </div>
          <p className="hero-copy">
            Post fresh alerts, review recent activity, and manage only the entries you own.
          </p>
        </div>

        <div className="stats-row">
          <div className="stat-card total">
            <span className="stat-icon">TR</span>
            <div>
              <p>Total Records</p>
              <h2>{items.length}</h2>
            </div>
          </div>
          <div className="stat-card lost">
            <span className="stat-icon">LS</span>
            <div>
              <p>Lost Reports</p>
              <h2>{items.filter((item) => item.type === "Lost").length}</h2>
            </div>
          </div>
          <div className="stat-card found">
            <span className="stat-icon">FD</span>
            <div>
              <p>Found Reports</p>
              <h2>{items.filter((item) => item.type === "Found").length}</h2>
            </div>
          </div>
        </div>

        {error ? <p className="error-msg">{error}</p> : null}
        {success ? <p className="success-msg">{success}</p> : null}

        <div className="card">
          <h3>Create New Alert</h3>
          <form onSubmit={handleAdd} className="add-form">
            <input
              name="itemName"
              placeholder="Item Name"
              value={form.itemName}
              onChange={handleChange}
              required
            />
            <select name="type" value={form.type} onChange={handleChange}>
              <option value="Lost">Lost</option>
              <option value="Found">Found</option>
            </select>
            <input
              name="location"
              placeholder="Location"
              value={form.location}
              onChange={handleChange}
              required
            />
            <input
              name="contactInfo"
              placeholder="Contact Info"
              value={form.contactInfo}
              onChange={handleChange}
              required
            />
            <input name="date" type="date" value={form.date} onChange={handleChange} />
            <textarea
              name="description"
              placeholder="Description"
              value={form.description}
              onChange={handleChange}
              required
            />
            <button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Publish Alert"}
            </button>
          </form>
        </div>

        <div className="search-bar">
          <input
            placeholder="Search by item name"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                handleSearch();
              }
            }}
          />
          <button onClick={handleSearch}>Search</button>
          <button
            className="reset-btn"
            onClick={() => {
              setSearch("");
              fetchItems();
            }}
          >
            Reset
          </button>
        </div>

        <div className="tab-row">
          {["all", "lost", "found"].map((tab) => (
            <button
              key={tab}
              className={`tab-btn ${activeTab === tab ? "active" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === "all" ? "All" : tab === "lost" ? "Lost" : "Found"}
            </button>
          ))}
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Activity Feed</h3>
            <span className="item-count">{filteredItems.length} active entries</span>
          </div>

          {loading ? <p className="empty-msg">Loading items...</p> : null}

          {!loading && filteredItems.length === 0 ? (
            <p className="empty-msg">No matching entries found.</p>
          ) : null}

          {!loading &&
            filteredItems.map((item) => {
              const isOwner = item.userId === currentUserId;

              return (
                <div className="item-card" key={item._id}>
                  <div className="item-header">
                    <div>
                      <span className="item-name">{item.itemName}</span>
                      <span
                        className={`item-badge ${
                          item.type === "Lost" ? "badge-lost" : "badge-found"
                        }`}
                      >
                        {item.type}
                      </span>
                    </div>

                    {isOwner ? (
                      <div className="item-actions">
                        <button
                          className="edit-btn"
                          onClick={() =>
                            setEditItem({
                              ...item,
                              date: formatDateForInput(item.date),
                            })
                          }
                        >
                          Edit
                        </button>
                        <button className="delete-btn" onClick={() => handleDelete(item._id)}>
                          Delete
                        </button>
                      </div>
                    ) : (
                      <span className="owner-badge">Shared entry</span>
                    )}
                  </div>

                  <p className="item-desc">{item.description}</p>

                  <div className="item-meta">
                    <span>Location: {item.location}</span>
                    <span>Contact: {item.contactInfo}</span>
                    <span>Date: {new Date(item.date).toLocaleDateString()}</span>
                  </div>
                </div>
              );
            })}
        </div>

        {editItem ? (
          <div className="modal-overlay">
            <div className="modal">
              <h3>Edit Entry</h3>
              <form onSubmit={handleEditSubmit}>
                <input
                  value={editItem.itemName}
                  onChange={(event) =>
                    setEditItem({ ...editItem, itemName: event.target.value })
                  }
                  placeholder="Item Name"
                  required
                />
                <select
                  value={editItem.type}
                  onChange={(event) => setEditItem({ ...editItem, type: event.target.value })}
                >
                  <option value="Lost">Lost</option>
                  <option value="Found">Found</option>
                </select>
                <input
                  value={editItem.location}
                  onChange={(event) =>
                    setEditItem({ ...editItem, location: event.target.value })
                  }
                  placeholder="Location"
                  required
                />
                <input
                  value={editItem.contactInfo}
                  onChange={(event) =>
                    setEditItem({ ...editItem, contactInfo: event.target.value })
                  }
                  placeholder="Contact Info"
                  required
                />
                <input
                  type="date"
                  value={editItem.date || ""}
                  onChange={(event) => setEditItem({ ...editItem, date: event.target.value })}
                />
                <textarea
                  value={editItem.description}
                  onChange={(event) =>
                    setEditItem({ ...editItem, description: event.target.value })
                  }
                  placeholder="Description"
                  required
                />
                <div className="modal-btns">
                  <button type="submit">Update</button>
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={() => setEditItem(null)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default Dashboard;
