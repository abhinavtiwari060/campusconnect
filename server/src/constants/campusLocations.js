export const QR_CAMPUS_LOCATIONS = [
  {
    code: 'LOC-VIB-502',
    name: 'VIB 502',
    building: 'Academic Block VIB',
    zone: '5th Floor Classroom',
  },
  {
    code: 'LOC-COMPUTER-LAB',
    name: 'Computer Lab',
    building: 'Technology Block',
    zone: '1st Floor Computing Labs',
  },
  {
    code: 'LOC-LIBRARY',
    name: 'Library',
    building: 'Knowledge Commons',
    zone: 'Central University Library',
  },
  {
    code: 'LOC-MAIN-BUILDING',
    name: 'Main Building',
    building: 'Administration & Academic Core',
    zone: 'Main Entrance & Ground Atrium',
  },
  {
    code: 'LOC-WASHROOM',
    name: 'Washroom',
    building: 'Academic Block A',
    zone: 'Ground Floor Restrooms',
  },
  {
    code: 'LOC-CAFETERIA',
    name: 'Cafeteria',
    building: 'Student Activity Hub',
    zone: 'Main Dining Hall',
  },
  {
    code: 'LOC-BLOCK-A',
    name: 'Academic Block A',
    building: 'Academic Block A',
    zone: 'Lecture Wing A',
  },
  {
    code: 'LOC-BLOCK-B',
    name: 'Academic Block B',
    building: 'Academic Block B',
    zone: 'Lecture Wing B',
  },
  {
    code: 'LOC-HOSTEL-A',
    name: 'Hostel Block A',
    building: 'Residential Wing',
    zone: 'North Hostel',
  },
  {
    code: 'LOC-HOSTEL-C',
    name: 'Hostel Block C',
    building: 'Residential Wing',
    zone: 'East Hostel',
  },
  {
    code: 'LOC-SPORTS',
    name: 'Sports Complex',
    building: 'Athletics Arena',
    zone: 'Outdoor Courts & Gym',
  },
];

export const ALL_CAMPUS_LOCATION_NAMES = QR_CAMPUS_LOCATIONS.map((loc) => loc.name);
