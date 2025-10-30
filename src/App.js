import React, { useState, useEffect } from 'react';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import toast, { Toaster } from 'react-hot-toast';
import './App.css';

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

// --- Mock Data Generation ---
const generateMockSolarData = () => {
  const data = [];
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

  for (let i = 0; i < 60; i++) {
    const timestamp = new Date(oneHourAgo.getTime() + i * 60 * 1000);
    const timeOfDay = timestamp.getHours() + timestamp.getMinutes() / 60;
    
    let output = 0;
    let sunIntensity = 0;
    let weatherCondition = 'Clear';
    
    if (timeOfDay > 6 && timeOfDay < 18) {
      const peakTime = 12;
      const spread = 6;
      const factor = 1 - Math.pow(Math.abs(timeOfDay - peakTime) / spread, 2);
      sunIntensity = Math.max(0.1, 1 * factor + (Math.random() * 0.1));
      
      if (Math.random() < 0.15) {
        weatherCondition = 'Cloudy';
        output = Math.max(0, 500 * sunIntensity * (0.5 + Math.random() * 0.3));
      } else if (Math.random() < 0.05) {
        weatherCondition = 'Rainy';
        output = Math.max(0, 500 * sunIntensity * (0.2 + Math.random() * 0.1));
      } else {
        weatherCondition = 'Clear';
        output = Math.max(0, 500 * sunIntensity + (Math.random() * 50));
      }
    } else {
      sunIntensity = 0;
      weatherCondition = 'Clear';
      output = Math.random() * 10;
    }

    const efficiency = Math.min(100, 95 + (Math.random() * 5));
    const maintenanceAlert = Math.random() < 0.02;

    data.push({
      timestamp: timestamp.toISOString(),
      power_output_W: parseFloat(output.toFixed(2)),
      sun_intensity: parseFloat(sunIntensity.toFixed(2)),
      weather: weatherCondition,
      efficiency: parseFloat(efficiency.toFixed(2)),
      maintenance_flag: maintenanceAlert,
      device_id: "mock-panel-001"
    });
  }
  return data;
};

// --- Subscription Logic ---
const getSubscriptionStatus = () => {
  const expiry = localStorage.getItem('subscriptionExpiry');
  const loggedIn = localStorage.getItem('isLoggedIn') === 'true';

  if (!loggedIn) return { status: 'loggedOut', trial: false };

  if (!expiry) return { status: 'none', trial: false };

  const expiryDate = new Date(expiry);
  const now = new Date();

  if (now < expiryDate) {
    const trialEnd = localStorage.getItem('trialEnd');
    const isTrial = trialEnd && new Date(trialEnd) > now;
    return { status: 'active', trial: isTrial };
  } else {
    localStorage.removeItem('subscriptionExpiry');
    localStorage.removeItem('trialEnd');
    return { status: 'expired', trial: false };
  }
};

const activateSubscription = (durationInDays, isTrial = false) => {
  const now = new Date();
  const expiryDate = new Date(now.getTime() + (durationInDays + 1) * 24 * 60 * 60 * 1000);
  localStorage.setItem('subscriptionExpiry', expiryDate.toISOString());
  if (isTrial) {
    const trialEndDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    localStorage.setItem('trialEnd', trialEndDate.toISOString());
  }
};

const loginUser = () => {
    localStorage.setItem('isLoggedIn', 'true');
};

const logoutUser = () => {
    localStorage.setItem('isLoggedIn', 'false');
    localStorage.removeItem('subscriptionExpiry');
    localStorage.removeItem('trialEnd');
};

// Main App Component
function App() {
  const [solarData, setSolarData] = useState([]);
  const [location, setLocation] = useState(null);
  const [, setLoading] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState(getSubscriptionStatus());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [connectionStep, setConnectionStep] = useState(0);
  // GeoLocation API Integration
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude });
        },
        (error) => {
          console.error("Geolocation error:", error);
          toast.error("Could not retrieve your location. Using default mock data.");
        }
      );
    } else {
      toast.error("Geolocation is not supported by your browser.");
    }
  }, []);

  // Data Simulation and Alerts
  useEffect(() => {
    if (subscriptionStatus.status === 'expired' || subscriptionStatus.status === 'loggedOut') {
      if (subscriptionStatus.status === 'expired') {
        toast.error('Your subscription has expired. Please resubscribe to continue.', { duration: 5000 });
      }
      setLoading(false);
      return;
    }
    
    setSolarData(generateMockSolarData());
    setLoading(false);

    const interval = setInterval(() => {
      setSolarData(prevData => {
        if (getSubscriptionStatus().status !== 'active') {
            clearInterval(interval);
            setLoading(false);
            return [];
        }

        const newData = [...prevData];
        const lastDataPoint = newData[newData.length - 1];
        const newTimestamp = new Date(new Date(lastDataPoint.timestamp).getTime() + 60000);
        const timeOfDay = newTimestamp.getHours() + newTimestamp.getMinutes() / 60;
        
        let newOutput, newSunIntensity, newWeather;
        
        if (timeOfDay > 6 && timeOfDay < 18) {
          const peakTime = 12;
          const spread = 6;
          const factor = 1 - Math.pow(Math.abs(timeOfDay - peakTime) / spread, 2);
          newSunIntensity = Math.max(0.1, 1 * factor + (Math.random() * 0.1));
          
          if (Math.random() < 0.15) {
            newWeather = 'Cloudy';
            newOutput = Math.max(0, 500 * newSunIntensity * (0.5 + Math.random() * 0.3));
          } else if (Math.random() < 0.05) {
            newWeather = 'Rainy';
            newOutput = Math.max(0, 500 * newSunIntensity * (0.2 + Math.random() * 0.1));
          } else {
            newWeather = 'Clear';
            newOutput = Math.max(0, 500 * newSunIntensity + (Math.random() * 50));
          }
        } else {
          newSunIntensity = 0;
          newWeather = 'Clear';
          newOutput = Math.random() * 10;
        }

        const newEfficiency = Math.min(100, 95 + (Math.random() * 5));
        const newMaintenanceFlag = Math.random() < 0.02;

        const newPoint = {
          timestamp: newTimestamp.toISOString(),
          power_output_W: parseFloat(newOutput.toFixed(2)),
          sun_intensity: parseFloat(newSunIntensity.toFixed(2)),
          weather: newWeather,
          efficiency: parseFloat(newEfficiency.toFixed(2)),
          maintenance_flag: newMaintenanceFlag,
          device_id: "mock-panel-001"
        };
        
        if (newMaintenanceFlag) {
          toast.error(`Maintenance Alert: Device ${newPoint.device_id} is reporting a potential issue!`, { duration: 5000 });
        }
        if (newOutput < 50 && newWeather === 'Clear') {
          toast(`Low Performance: Device ${newPoint.device_id} output is unexpectedly low.`, { duration: 3000 });
        }
        
        newData.push(newPoint);

        if (newData.length > 60) {
          newData.shift();
        }
        return newData;
      });
    }, 10000);

    return () => clearInterval(interval);
  }, [subscriptionStatus]);

  const handleSubscribe = (plan) => {
    let duration = 0;
    if (plan === 'trial') duration = 7;
    else if (plan === 'biweekly') duration = 14;
    else if (plan === 'monthly') duration = 30;
    activateSubscription(duration, plan === 'trial');
    setShowPaymentModal(false);
    setSubscriptionStatus(getSubscriptionStatus());
    toast.success('Subscription activated! Enjoy your plan.', { duration: 5000 });
  };
  
  const handleLogout = () => {
    logoutUser();
    setSubscriptionStatus(getSubscriptionStatus());
    toast.success('Logged out successfully.', { duration: 3000 });
  };

  const lastDataPoint = solarData.length > 0 ? solarData[solarData.length - 1] : {};
  const maintenanceStatus = solarData.some(d => d.maintenance_flag) ? 'Maintenance Required' : 'All Systems Optimal';

  const chartData = {
    labels: solarData.map(d => new Date(d.timestamp).toLocaleTimeString()),
    datasets: [
      {
        label: 'Power Output (W)',
        data: solarData.map(d => d.power_output_W),
        borderColor: 'rgb(53, 162, 235)',
        backgroundColor: 'rgba(53, 162, 235, 0.5)',
        yAxisID: 'y',
      },
      {
        label: 'Sun Intensity',
        data: solarData.map(d => d.sun_intensity * 500),
        borderColor: 'rgb(255, 205, 86)',
        backgroundColor: 'rgba(255, 205, 86, 0.5)',
        yAxisID: 'y1',
      }
    ],
  };

  const chartOptions = {
    responsive: true,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { position: 'top' },
      title: { display: true, text: 'Real-time Solar Metrics' },
    },
    scales: {
      y: { type: 'linear', display: true, position: 'left', title: { display: true, text: 'Power (Watts)' } },
      y1: { type: 'linear', display: true, position: 'right', title: { display: true, text: 'Sun Intensity (Scaled)' }, grid: { drawOnChartArea: false } }
    }
  };

  const renderContent = () => {
    if (subscriptionStatus.status === 'loggedOut') {
        return <LoginComponent setSubscriptionStatus={setSubscriptionStatus} />;
    }
    if (subscriptionStatus.status !== 'active') {
        return (
            <div className="subscription-gate">
                <h2>Access Denied</h2>
                <p>Your subscription is inactive. Please subscribe to view the full dashboard.</p>
                <button className="subscribe-btn large" onClick={() => setShowPaymentModal(true)}>
                    Subscribe Now
                </button>
            </div>
        );
    }
    if (connectionStep < 4) {
        return <ConnectionWizard step={connectionStep} setStep={setConnectionStep} />;
    }
    
    return (
        <>
            <div className="tab-navigation">
                <button className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>Dashboard</button>
                <button className={`tab-btn ${activeTab === 'support' ? 'active' : ''}`} onClick={() => setActiveTab('support')}>Support</button>
            </div>

            {activeTab === 'dashboard' && (
                <>
                    <div className="dashboard-grid">
                        <div className="card location-card">
                            <h2>Location</h2>
                            {location ? (
                                <p>Lat: {location.latitude.toFixed(4)}, Lon: {location.longitude.toFixed(4)}</p>
                            ) : (
                                <p>Location access denied. Using mock data.</p>
                            )}
                            <p className="integration-info">Simulated weather based on location data.</p>
                            <div className="social-share">
                                <button className="share-btn" onClick={() => toast.success('Sharing to Facebook...')}>Share on Facebook</button>
                                <button className="share-btn" onClick={() => toast.success('Sharing to Twitter...')}>Share on Twitter</button>
                            </div>
                        </div>
                        <div className={`card maintenance-card ${solarData.some(d => d.maintenance_flag) ? 'alert' : ''}`}>
                            <h2>Maintenance Status</h2>
                            <p className="status-text">{maintenanceStatus}</p>
                            {solarData.some(d => d.maintenance_flag) && (
                                <p className="sub-text">Please inspect module mock-panel-001.</p>
                            )}
                        </div>
                        <div className="card performance-card">
                            <h2>Live Performance</h2>
                            <p className="large-value">{lastDataPoint.power_output_W} W</p>
                            <p className="sub-text">Current Power Output</p>
                        </div>
                        <div className="card weather-card">
                            <h2>Current Weather</h2>
                            <p className="large-value">{lastDataPoint.weather}</p>
                            <p className="sub-text">Sun Intensity: {lastDataPoint.sun_intensity}</p>
                        </div>
                    </div>
                    <div className="chart-container">
                        <Line data={chartData} options={chartOptions} />
                    </div>
                </>
            )}

            {activeTab === 'support' && <SupportComponent />}
        </>
    );
  };

  return (
    <div className="App">
      <Toaster />
      <header className="App-header">
        <h1>Professional Solar Dashboard</h1>
        {subscriptionStatus.status !== 'loggedOut' ? (
            <>
                {subscriptionStatus.status !== 'active' && (
                    <button className="subscribe-btn" onClick={() => setShowPaymentModal(true)}>
                        Subscribe Now
                    </button>
                )}
                <button className="logout-btn" onClick={handleLogout}>Logout</button>
            </>
        ) : null}
      </header>
      <main className="App-main">
        {showPaymentModal && <PaymentModal setShowModal={setShowPaymentModal} onSubscribe={handleSubscribe} />}
        {renderContent()}
      </main>
    </div>
  );
}

// Payment Modal Component
const PaymentModal = ({ setShowModal, onSubscribe }) => {
  const [activePlan, setActivePlan] = useState('biweekly');

  const handlePayment = (e) => {
    e.preventDefault();
    onSubscribe(activePlan);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Choose a Plan</h2>
          <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
        </div>
        <div className="plan-options">
          <div className={`plan-card ${activePlan === 'trial' ? 'active' : ''}`} onClick={() => setActivePlan('trial')}>
            <h3>7-day Free Trial</h3>
            <p>Explore all features for free.</p>
          </div>
          <div className={`plan-card ${activePlan === 'biweekly' ? 'active' : ''}`} onClick={() => setActivePlan('biweekly')}>
            <h3>Bi-weekly</h3>
            <p>#5,000 / 2 weeks</p>
          </div>
          <div className={`plan-card ${activePlan === 'monthly' ? 'active' : ''}`} onClick={() => setActivePlan('monthly')}>
            <h3>Monthly</h3>
            <p>#10,000 / month</p>
          </div>
        </div>
        <form onSubmit={handlePayment} className="payment-form">
          {activePlan !== 'trial' && (
            <div className="form-group">
              <label htmlFor="accountDetails">Enter Account Details (Mock Payment)</label>
              <input type="text" id="accountDetails" required placeholder="Account Number or Name" />
            </div>
          )}
          <button type="submit" className="payment-btn">
            {activePlan === 'trial' ? 'Start Free Trial' : 'Pay and Subscribe'}
          </button>
        </form>
      </div>
    </div>
  );
};
// Support Component with basic FAQ
const SupportComponent = () => {
    return (
        <div className="support-container">
            <h2>Support & FAQ</h2>
            <div className="card">
                <h3>Frequently Asked Questions</h3>
                <div className="faq-list">
                    <details className="faq-item">
                        <summary className="faq-question">Why is my solar output low?</summary>
                        <p className="faq-answer">Low output can be caused by weather conditions (cloudy or rainy), dust or debris on the panels, or a system malfunction. Check the weather and ensure your panels are clean.</p>
                    </details>
                    <details className="faq-item">
                        <summary className="faq-question">How do I renew my subscription?</summary>
                        <p className="faq-answer">Click the "Subscribe" button in the header and choose a plan. Your subscription will be renewed automatically after the payment is completed.</p>
                    </details>
                </div>
            </div>
        </div>
    );
};

// --- New Components ---
const LoginComponent = ({ setSubscriptionStatus }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');

    const handleLogin = (e) => {
        e.preventDefault();
        if (username && password) {
            loginUser();
            setSubscriptionStatus(getSubscriptionStatus());
            toast.success('Logged in successfully!');
        } else {
            toast.error('Please enter both username and password.');
        }
    };

    return (
        <div className="login-container">
            <form className="login-form" onSubmit={handleLogin}>
                <h2>Login</h2>
                <div className="form-group">
                    <label>Username</label>
                    <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required />
                </div>
                <div className="form-group">
                    <label>Password</label>
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>
                <button type="submit" className="login-btn">Login</button>
            </form>
        </div>
    );
};

const ConnectionWizard = ({ step, setStep }) => {
    const [wifiName, setWifiName] = useState('');

    const renderStep = () => {
        switch(step) {
            case 0:
                return (
                    <div className="wizard-step">
                        <h2>Step 1: Locate Inverter</h2>
                        <p>Searching for nearby inverters...</p>
                        <div className="spinner"></div>
                        <button className="wizard-btn" onClick={() => setTimeout(() => setStep(1), 3000)}>Next</button>
                    </div>
                );
            case 1:
                return (
                    <div className="wizard-step">
                        <h2>Step 2: Connect to Wi-Fi</h2>
                        <div className="form-group">
                            <label>Home Wi-Fi Network</label>
                            <input type="text" value={wifiName} onChange={(e) => setWifiName(e.target.value)} placeholder="Enter Network Name" required />
                        </div>
                        <button className="wizard-btn" onClick={() => setTimeout(() => setStep(2), 2000)}>Connect</button>
                    </div>
                );
            case 2:
                return (
                    <div className="wizard-step">
                        <h2>Step 3: Register Device</h2>
                        <p>Enter the device's serial number or scan the QR code.</p>
                        <div className="form-group">
                            <label>Serial Number</label>
                            <input type="text" value="mock-panel-001" readOnly />
                        </div>
                        <button className="wizard-btn" onClick={() => setTimeout(() => setStep(3), 1000)}>Register</button>
                    </div>
                );
            case 3:
                return (
                    <div className="wizard-step">
                        <h2>Step 4: Connection Successful!</h2>
                        <p>Your solar app is now connected.</p>
                        <button className="wizard-btn" onClick={() => setStep(4)}>Go to Dashboard</button>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="wizard-container">
            {renderStep()}
        </div>
    );
};

export default App;