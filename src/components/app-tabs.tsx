
import { Tabs } from 'expo-router';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';

const COLORS = {
  background: '#FFFDF5',
  active: '#333333',
  inactive: '#999999',
};

export default function AppTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.active,
        tabBarInactiveTintColor: COLORS.inactive,

        tabBarStyle: {
          backgroundColor: COLORS.background,
          borderTopColor: '#EEEEEE',
          height: 65,
          paddingTop: 6,
          paddingBottom: 8,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      {/* Beranda */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
          tabBarIcon: ({ color }) => (
            <FontAwesome6
              name="house"
              size={21}
              color={color}
              iconStyle="solid"
            />
          ),
        }}
      />

      {/* Explore */}
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color }) => (
            <FontAwesome6
              name="map-location-dot"
              size={21}
              color={color}
              iconStyle="solid"
            />
          ),
        }}
      />

      {/* Tambah Event */}
      <Tabs.Screen
        name="add-event"
        options={{
          title: 'Tambah Event',
          tabBarIcon: ({ color }) => (
            <FontAwesome6
              name="calendar-plus"
              size={21}
              color={color}
              iconStyle="solid"
            />
          ),
        }}
      />

      {/* Profil */}
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color }) => (
            <FontAwesome6
              name="user"
              size={21}
              color={color}
              iconStyle="solid"
            />
          ),
        }}
      />

      {/* Halaman tambahan, tidak ditampilkan di Bottom Navigation */}
      <Tabs.Screen
        name="gmap"
        options={{ href: null }}
      />

      <Tabs.Screen
        name="lokasi"
        options={{ href: null }}
      />
    </Tabs>
  );
}
