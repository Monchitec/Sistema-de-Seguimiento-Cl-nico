import type { FamilyContactRecord } from "@/types/family";
import type { Patient } from "@/types/patient";
import type { PendingTask } from "@/types/pending";
import type { ClinicalReport } from "@/types/report";

export interface AppStoreState {
  patients: Patient[];
  tasks: PendingTask[];
  familyRecords: Record<string, FamilyContactRecord>;
  reports: ClinicalReport[];
}

export const INITIAL_SEED_DATA: AppStoreState = {
  patients: [
    {
      id: "p-1",
      dni: "42819304",
      firstName: "María Elena",
      lastName: "Quispe Rojas",
      bedNumber: "Cama 302-A",
      phone: "987 412 309",
      side: "A",
    },
    {
      id: "p-2",
      dni: "10948271",
      firstName: "Carlos Alberto",
      lastName: "Mendoza Silva",
      bedNumber: "Cama 305-B",
      phone: "945 812 390",
      side: "A",
    },
    {
      id: "p-3",
      dni: "71452890",
      firstName: "Lucía Fernanda",
      lastName: "Paredes Ríos",
      bedNumber: "Cama 308-A",
      phone: "992 104 778",
      side: "A",
    },
    {
      id: "p-4",
      dni: "08561239",
      firstName: "Jorge Luis",
      lastName: "Huamán Ccahuana",
      bedNumber: "Cama 311-C",
      phone: "961 330 415",
      side: "A",
    },
    {
      id: "p-5",
      dni: "45690123",
      firstName: "Rosaura Milagros",
      lastName: "Vega Salazar",
      bedNumber: "Cama 314-A",
      phone: "974 520 811",
      side: "Z",
    },
    {
      id: "p-6",
      dni: "23891045",
      firstName: "Pedro Antonio",
      lastName: "Chávez Luján",
      bedNumber: "Cama 317-B",
      phone: "953 209 642",
      side: "Z",
    },
    {
      id: "p-7",
      dni: "60129483",
      firstName: "Ana Sofía",
      lastName: "Torres Benítez",
      bedNumber: "Cama 320-A",
      phone: "981 745 120",
      side: "Z",
    },
  ],
  tasks: [
    {
      id: "t-1",
      patientId: "p-1",
      title: "Tomografía cerebral s/c",
      scheduledDate: "2026-12-03",
      status: "pending",
      attachments: [
        {
          id: "demo-att-tac-1",
          name: "TAC-Cerebral-SC-Corte14.svg",
          mimeType: "image/svg+xml",
          kind: "image",
          size: 4200,
          width: 1200,
          height: 1200,
          compressed: true,
          createdAt: "2026-12-03T18:10:00",
          staticUrl: "/demo/tac-cerebral-ejemplo.svg",
        },
      ],
    },
    {
      id: "t-2",
      patientId: "p-1",
      title: "Interconsulta Cardiología",
      scheduledDate: "2026-12-03",
      status: "in_progress",
      startedAt: "2026-12-03T16:20:00",
    },
    {
      id: "t-3",
      patientId: "p-2",
      title: "Tomografía abdominal con contraste",
      scheduledDate: "2026-12-03",
      status: "in_progress",
      startedAt: "2026-12-03T17:10:00",
    },
    {
      id: "t-4",
      patientId: "p-3",
      title: "Ecografía Doppler MMII",
      scheduledDate: "2026-12-04",
      status: "completed",
      startedAt: "2026-12-03T14:00:00",
      completedAt: "2026-12-03T15:45:00",
      attachments: [
        {
          id: "demo-att-doppler-1",
          name: "Eco-Doppler-Venosa-MMII.svg",
          mimeType: "image/svg+xml",
          kind: "image",
          size: 3800,
          width: 1200,
          height: 900,
          compressed: true,
          createdAt: "2026-12-03T15:40:00",
          staticUrl: "/demo/ecografia-doppler-ejemplo.svg",
        },
      ],
    },
    {
      id: "t-5",
      patientId: "p-4",
      title: "Radiografía de tórax portátil",
      scheduledDate: "2026-12-03",
      status: "pending",
      attachments: [
        {
          id: "demo-att-rx-1",
          name: "RX-Torax-Portatil-AP.svg",
          mimeType: "image/svg+xml",
          kind: "image",
          size: 5100,
          width: 1200,
          height: 1400,
          compressed: true,
          createdAt: "2026-12-03T16:00:00",
          staticUrl: "/demo/rx-torax-ejemplo.svg",
        },
      ],
    },
    {
      id: "t-6",
      patientId: "p-4",
      title: "Perfil hepático de control",
      scheduledDate: "2026-12-03",
      status: "completed",
      startedAt: "2026-12-03T11:00:00",
      completedAt: "2026-12-03T13:30:00",
    },
    {
      id: "t-7",
      patientId: "p-5",
      title: "Endoscopía digestiva alta",
      scheduledDate: "2026-12-04",
      status: "pending",
    },
    {
      id: "t-8",
      patientId: "p-6",
      title: "Hemocultivos x2",
      scheduledDate: "2026-12-03",
      status: "in_progress",
      startedAt: "2026-12-03T18:05:00",
    },
    {
      id: "t-9",
      patientId: "p-7",
      title: "Resonancia magnética",
      scheduledDate: "2026-12-03",
      status: "completed",
      startedAt: "2026-12-03T10:15:00",
      completedAt: "2026-12-03T12:40:00",
    },
    {
      id: "t-10",
      patientId: "p-7",
      title: "Valoración Neumología",
      scheduledDate: "2026-12-04",
      status: "pending",
    },
  ],
  familyRecords: {
    "p-1": {
      patientId: "p-1",
      status: "informed",
      updatedAt: "Hoy, 18:40",
      note: "Se informó a hija presencialmente en visita.",
    },
    "p-2": {
      patientId: "p-2",
      status: "not_informed",
      updatedAt: "Hoy, 19:15",
      note: "Sin respuesta telefónica, reintentar tras lectura de TAC.",
    },
    "p-3": {
      patientId: "p-3",
      status: "informed",
      updatedAt: "Hoy, 17:10",
      note: "Informado sobre resultado favorable de Doppler.",
    },
    "p-4": {
      patientId: "p-4",
      status: "not_informed",
      updatedAt: "Sin contacto reciente",
    },
    "p-5": {
      patientId: "p-5",
      status: "informed",
      updatedAt: "Hoy, 16:05",
      note: "Se explicó preparación de ayuno para endoscopía.",
    },
    "p-6": {
      patientId: "p-6",
      status: "not_informed",
      updatedAt: "Hoy, 19:45",
    },
    "p-7": {
      patientId: "p-7",
      status: "unregistered",
    },
  },
  reports: [
    {
      id: "r-1",
      patientId: "p-1",
      date: "2026-12-03",
      contentHtml:
        "<p><strong>Evolución de guardia:</strong> Se coordina <em>Tomografía cerebral s/c</em> para evaluación neurológica. Familiar directo informado del plan.</p>",
      createdAt: "2026-12-03T18:45:00",
      updatedAt: "2026-12-03T18:45:00",
    },
    {
      id: "r-2",
      patientId: "p-2",
      date: "2026-12-03",
      contentHtml:
        "<p><strong>Pendiente prioritario:</strong> En proceso toma de <u>Tomografía abdominal con contraste</u>.</p><ul><li>Verificar función renal previa al contraste.</li><li>Reintentar comunicación con familiar al obtener lectura preliminar.</li></ul>",
      createdAt: "2026-12-03T19:20:00",
      updatedAt: "2026-12-03T19:20:00",
    },
  ],
};
