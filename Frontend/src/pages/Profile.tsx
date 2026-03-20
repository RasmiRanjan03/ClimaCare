import { User, Mail, MapPin, Calendar, Edit3, LogOut, Phone } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import GlassCard from "@/components/GlassCard";
import { useAppContext } from "@/context/AppContext";
import { useState, useEffect } from "react";

const Profile = () => {
  const { user, logout } = useAppContext();
  const [profileData, setProfileData] = useState(user);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    mobile: user?.mobile || ""
  });

  useEffect(() => {
    setProfileData(user);
    setEditForm({
      name: user?.name || "",
      email: user?.email || "",
      mobile: user?.mobile || ""
    });
  }, [user]);

  const handleEditProfile = async () => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${API_URL}/api/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(editForm)
      });

      const data = await response.json();
      
      if (data.status === 'success') {
        setProfileData(data.data.user);
        setIsEditing(false);
        // Update user in context
        if (window.location.pathname === '/profile') {
          window.location.reload();
        }
      } else {
        alert(data.message || 'Failed to update profile');
      }
    } catch (err) {
      alert('Failed to update profile. Please try again.');
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditForm({
      name: profileData?.name || "",
      email: profileData?.email || "",
      mobile: profileData?.mobile || ""
    });
  };

  if (!profileData) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading profile...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">Profile</h1>
          <p className="text-muted-foreground">Manage your account information</p>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 text-white font-semibold text-sm hover:bg-red-700 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Avatar section */}
        <GlassCard className="flex flex-col items-center" hover={false}>
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center mb-4">
            <User className="w-10 h-10 text-primary-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">{profileData.name}</h3>
          <p className="text-sm text-muted-foreground">Climate Advocate</p>
          <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <Calendar className="w-3 h-3" />
            Joined {new Date(profileData.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
          </div>
        </GlassCard>

        {/* Info */}
        <GlassCard className="lg:col-span-2" hover={false}>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-foreground">Personal Information</h3>
            {!isEditing ? (
              <button 
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 text-sm text-primary hover:opacity-80 transition-opacity"
              >
                <Edit3 className="w-4 h-4" />
                Edit
              </button>
            ) : (
              <div className="flex gap-2">
                <button 
                  onClick={handleEditProfile}
                  className="flex items-center gap-2 text-sm text-green-600 hover:opacity-80 transition-opacity"
                >
                  Save
                </button>
                <button 
                  onClick={handleCancelEdit}
                  className="flex items-center gap-2 text-sm text-red-600 hover:opacity-80 transition-opacity"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
          <div className="space-y-5">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Full Name</label>
              <div className="flex items-center gap-3 bg-muted/30 border border-border rounded-lg px-4 py-3">
                <User className="w-4 h-4 text-muted-foreground" />
                {isEditing ? (
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                    className="flex-1 bg-transparent outline-none text-sm text-foreground"
                  />
                ) : (
                  <span className="text-sm text-foreground">{profileData.name}</span>
                )}
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Email</label>
              <div className="flex items-center gap-3 bg-muted/30 border border-border rounded-lg px-4 py-3">
                <Mail className="w-4 h-4 text-muted-foreground" />
                {isEditing ? (
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                    className="flex-1 bg-transparent outline-none text-sm text-foreground"
                  />
                ) : (
                  <span className="text-sm text-foreground">{profileData.email}</span>
                )}
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Mobile Number</label>
              <div className="flex items-center gap-3 bg-muted/30 border border-border rounded-lg px-4 py-3">
                <Phone className="w-4 h-4 text-muted-foreground" />
                {isEditing ? (
                  <input
                    type="tel"
                    value={editForm.mobile}
                    onChange={(e) => setEditForm({...editForm, mobile: e.target.value})}
                    placeholder="Enter 10-digit mobile number"
                    className="flex-1 bg-transparent outline-none text-sm text-foreground"
                    maxLength={10}
                  />
                ) : (
                  <span className="text-sm text-foreground">{profileData.mobile || 'Not added'}</span>
                )}
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Location</label>
              <div className="flex items-center gap-3 bg-muted/30 border border-border rounded-lg px-4 py-3">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-foreground">India</span>
              </div>
            </div>
          </div>
        </GlassCard>
      </div>
    </DashboardLayout>
  );
};

export default Profile;
