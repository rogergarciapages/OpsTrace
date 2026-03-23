-- Parts
CREATE TABLE IF NOT EXISTS parts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    part_number VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Locations
CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Logistic Units
CREATE TABLE IF NOT EXISTS logistic_units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    unit_code VARCHAR(100) UNIQUE NOT NULL,
    part_id UUID REFERENCES parts(id),
    packaging_type VARCHAR(10) NOT NULL,
    quantity INTEGER NOT NULL,
    parent_id UUID REFERENCES logistic_units(id) NULL,
    current_location_id UUID REFERENCES locations(id),
    status VARCHAR(50) DEFAULT 'available',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Pallets
CREATE TABLE IF NOT EXISTS pallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pallet_code VARCHAR(100) UNIQUE NOT NULL,
    location_id UUID REFERENCES locations(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Pallet Items
CREATE TABLE IF NOT EXISTS pallet_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pallet_id UUID REFERENCES pallets(id) ON DELETE CASCADE,
    logistic_unit_id UUID REFERENCES logistic_units(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Transfers
CREATE TABLE IF NOT EXISTS transfers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transfer_code VARCHAR(100) UNIQUE NOT NULL,
    source_location_id UUID REFERENCES locations(id),
    destination_location_id UUID REFERENCES locations(id),
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Transfer Items
CREATE TABLE IF NOT EXISTS transfer_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transfer_id UUID REFERENCES transfers(id) ON DELETE CASCADE,
    logistic_unit_id UUID REFERENCES logistic_units(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Incidents
CREATE TABLE IF NOT EXISTS incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(50) NOT NULL,
    location_id UUID REFERENCES locations(id),
    description TEXT,
    severity VARCHAR(20) DEFAULT 'low',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
