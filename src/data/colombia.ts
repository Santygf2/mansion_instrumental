// Lista reducida de departamentos y ciudades de Colombia para el checkout.
export interface ColombiaDepartment {
  name: string;
  cities: string[];
}

export const colombiaDepartments: ColombiaDepartment[] = [
  { name: "Antioquia", cities: ["Medellín", "Envigado", "Bello", "Itagüí", "Rionegro"] },
  { name: "Atlántico", cities: ["Barranquilla", "Soledad", "Puerto Colombia"] },
  { name: "Bogotá D.C.", cities: ["Bogotá"] },
  { name: "Bolívar", cities: ["Cartagena", "Magangué", "Turbaco"] },
  { name: "Caldas", cities: ["Manizales", "Villamaría", "La Dorada"] },
  { name: "Cundinamarca", cities: ["Soacha", "Chía", "Zipaquirá", "Facatativá"] },
  { name: "Santander", cities: ["Bucaramanga", "Floridablanca", "Girón"] },
  { name: "Valle del Cauca", cities: ["Cali", "Palmira", "Buenaventura", "Tuluá"] },
  { name: "Risaralda", cities: ["Pereira", "Dosquebradas", "Santa Rosa de Cabal"] },
  { name: "Córdoba", cities: ["Montería", "Cereté", "Lorica"] },
  { name: "Nariño", cities: ["Pasto", "Tumaco", "Ipiales"] },
  { name: "Tolima", cities: ["Ibagué", "Espinal", "Melgar"] },
];

export function getCitiesByDepartment(department: string): string[] {
  const match = colombiaDepartments.find((item) => item.name === department);
  return match?.cities ?? [];
}
