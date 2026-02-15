import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Clean existing data
  await prisma.event.deleteMany();
  await prisma.visagismoResult.deleteMany();
  await prisma.testSession.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.user.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.interestForm.deleteMany();
  await prisma.asset.deleteMany();

  const senhaHash = await bcrypt.hash("123456", 10);

  // Create admin user (no tenant)
  const admin = await prisma.user.create({
    data: {
      nome: "Admin Optilead",
      email: "admin@optilead.com",
      senhaHash,
      role: "admin",
    },
  });

  // Create tenants
  const tenant1 = await prisma.tenant.create({
    data: {
      nome: "Ótica Visão Clara",
      slug: "visao-clara",
      uf: "SP",
      cidade: "São Paulo",
      whatsapp: "5511999999999",
      status: "ativa",
    },
  });

  const tenant2 = await prisma.tenant.create({
    data: {
      nome: "Ótica Olhar Digital",
      slug: "olhar-digital",
      uf: "RJ",
      cidade: "Rio de Janeiro",
      whatsapp: "5521888888888",
      status: "ativa",
    },
  });

  const tenant3 = await prisma.tenant.create({
    data: {
      nome: "Ótica Novo Horizonte",
      slug: "novo-horizonte",
      uf: "MG",
      cidade: "Belo Horizonte",
      status: "trial",
    },
  });

  // Create users for tenants
  await prisma.user.create({
    data: {
      nome: "Maria Silva",
      email: "maria@visaoclara.com",
      senhaHash,
      role: "owner",
      tenantId: tenant1.id,
    },
  });

  await prisma.user.create({
    data: {
      nome: "João Santos",
      email: "joao@olhardigital.com",
      senhaHash,
      role: "owner",
      tenantId: tenant2.id,
    },
  });

  await prisma.user.create({
    data: {
      nome: "Ana Oliveira",
      email: "ana@visaoclara.com",
      senhaHash,
      role: "seller",
      tenantId: tenant1.id,
    },
  });

  // Create leads for tenant1 (Visão Clara) - 25 leads spread over last 60 days
  const nomes = ["Carlos Mendes", "Fernanda Lima", "Ricardo Souza", "Patrícia Alves", "Marcos Oliveira", "Juliana Costa", "Pedro Martins", "Luciana Ferreira", "André Santos", "Camila Rodrigues", "Bruno Pereira", "Tatiane Nascimento", "Felipe Araújo", "Renata Barbosa", "Gustavo Lopes", "Aline Ribeiro", "Daniel Cardoso", "Priscila Gomes", "Thiago Moreira", "Vanessa Dias", "Lucas Teixeira", "Beatriz Correia", "Eduardo Pinto", "Isabela Vieira", "Roberto Nunes"];
  
  const statuses = ["novo", "novo", "novo", "contatado", "contatado", "agendado", "agendado", "venda", "venda", "perdido"];
  const sexos = ["masculino", "feminino"];
  const motivosPerda = ["nao_respondeu", "sem_interesse", "preco"];

  const leads1 = [];
  for (let i = 0; i < 25; i++) {
    const daysAgo = Math.floor(Math.random() * 60);
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const status = statuses[i % statuses.length];
    
    const lead = await prisma.lead.create({
      data: {
        tenantId: tenant1.id,
        nome: nomes[i],
        telefone: `551199${String(Math.floor(Math.random() * 9000000 + 1000000))}`,
        email: `${nomes[i].toLowerCase().replace(/ /g, ".")}@email.com`,
        idade: Math.floor(Math.random() * 50 + 18),
        sexo: sexos[i % 2],
        status,
        motivoPerda: status === "perdido" ? motivosPerda[Math.floor(Math.random() * motivosPerda.length)] : null,
        createdAt: date,
      },
    });
    leads1.push(lead);
  }

  // Create leads for tenant2 - 15 leads
  const leads2 = [];
  for (let i = 0; i < 15; i++) {
    const daysAgo = Math.floor(Math.random() * 45);
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const status = statuses[i % statuses.length];

    const lead = await prisma.lead.create({
      data: {
        tenantId: tenant2.id,
        nome: `Lead RJ ${i + 1}`,
        telefone: `552198${String(Math.floor(Math.random() * 9000000 + 1000000))}`,
        email: `lead.rj.${i + 1}@email.com`,
        idade: Math.floor(Math.random() * 50 + 18),
        sexo: sexos[i % 2],
        status,
        motivoPerda: status === "perdido" ? motivosPerda[Math.floor(Math.random() * motivosPerda.length)] : null,
        createdAt: date,
      },
    });
    leads2.push(lead);
  }

  // Create test sessions for first 15 leads of tenant1
  const riscos = ["baixo", "medio", "alto"];
  const recomendacoes = ["suave", "recomendada", "urgente"];

  for (let i = 0; i < 15; i++) {
    const lead = leads1[i];
    const completed = i < 12;
    const risco = riscos[i % 3];
    const rec = recomendacoes[i % 3];
    const score = risco === "baixo" ? 1 : risco === "medio" ? 3 : 5;

    await prisma.testSession.create({
      data: {
        tenantId: tenant1.id,
        leadId: lead.id,
        etapaAtual: completed ? "completo" : "snellen_longe",
        respostasAnamnese: JSON.stringify({
          ultimoExame: "1a",
          usaOculos: "sim",
          fazendoTeste: "com_oculos",
          sintomas: i % 3 === 2 ? ["dor_cabeca", "tontura"] : ["nenhum"],
          desconfortos: ["nenhum"],
          noiteIncomoda: ["farois"],
        }),
        respostasIshihara: JSON.stringify([
          { plate: 1, answer: "12", correct: true },
          { plate: 2, answer: i % 4 === 0 ? "3" : "8", correct: i % 4 !== 0 },
          { plate: 3, answer: "6", correct: true },
        ]),
        respostasSnellenLonge: completed ? JSON.stringify({
          dificuldades: ["tv"],
          input: i % 3 === 2 ? "TOX" : "TOZ",
          gabarito: "TOZ",
          acertou: i % 3 !== 2,
        }) : null,
        respostasSnellenPerto: completed ? JSON.stringify({
          dificuldades: ["celular_computador"],
          input: i % 4 === 0 ? "FDPLTCXX" : "FDPLTCEO",
          gabarito: "FDPLTCEO",
          acertou: i % 4 !== 0,
        }) : null,
        respostasDuocromia: completed ? JSON.stringify({ resposta: i % 3 === 0 ? "verde" : "igual" }) : null,
        scoreFinal: completed ? score : null,
        riscoNivel: completed ? risco : null,
        recomendacaoConsulta: completed ? rec : null,
        completedAcuidade: completed,
        completedVisagismo: i < 8,
        startedAt: lead.createdAt,
        completedAt: completed ? new Date(new Date(lead.createdAt).getTime() + 600000) : null,
      },
    });
  }

  // Create test sessions for tenant2 leads
  for (let i = 0; i < 10; i++) {
    const lead = leads2[i];
    await prisma.testSession.create({
      data: {
        tenantId: tenant2.id,
        leadId: lead.id,
        etapaAtual: i < 7 ? "completo" : "anamnese",
        completedAcuidade: i < 7,
        completedVisagismo: i < 4,
        scoreFinal: i < 7 ? (i % 3 + 1) * 2 : null,
        riscoNivel: i < 7 ? riscos[i % 3] : null,
        recomendacaoConsulta: i < 7 ? recomendacoes[i % 3] : null,
        startedAt: lead.createdAt,
      },
    });
  }

  // Create events for leads
  for (const lead of [...leads1, ...leads2]) {
    await prisma.event.create({
      data: {
        tenantId: lead.tenantId,
        leadId: lead.id,
        type: "lead_created",
        createdAt: lead.createdAt,
      },
    });

    await prisma.event.create({
      data: {
        tenantId: lead.tenantId,
        leadId: lead.id,
        type: "session_started",
        createdAt: new Date(new Date(lead.createdAt).getTime() + 1000),
      },
    });
  }

  // Create completion events for completed sessions
  for (let i = 0; i < 12; i++) {
    await prisma.event.create({
      data: {
        tenantId: tenant1.id,
        leadId: leads1[i].id,
        type: "acuidade_completed",
        createdAt: new Date(new Date(leads1[i].createdAt).getTime() + 300000),
      },
    });
  }

  for (let i = 0; i < 8; i++) {
    await prisma.event.create({
      data: {
        tenantId: tenant1.id,
        leadId: leads1[i].id,
        type: "visagismo_completed",
        createdAt: new Date(new Date(leads1[i].createdAt).getTime() + 600000),
      },
    });
  }

  for (let i = 0; i < 7; i++) {
    await prisma.event.create({
      data: {
        tenantId: tenant2.id,
        leadId: leads2[i].id,
        type: "acuidade_completed",
        createdAt: new Date(new Date(leads2[i].createdAt).getTime() + 300000),
      },
    });
  }

  // Create default assets
  const assets = [
    { tipo: "ishihara", nome: "Placa 1 - Número 12", url: "/assets/ishihara-1.png", gabarito: "12", ordem: 1 },
    { tipo: "ishihara", nome: "Placa 2 - Número 8", url: "/assets/ishihara-2.png", gabarito: "8", ordem: 2 },
    { tipo: "ishihara", nome: "Placa 3 - Número 6", url: "/assets/ishihara-3.png", gabarito: "6", ordem: 3 },
    { tipo: "snellen_longe", nome: "Tabela Snellen - Longe", url: "/assets/snellen-longe.png", gabarito: "TOZ", ordem: 1 },
    { tipo: "snellen_perto", nome: "Tabela Snellen - Perto", url: "/assets/snellen-perto.png", gabarito: "FDPLTCEO", ordem: 1 },
    { tipo: "duocromia", nome: "Teste Duocromia", url: "/assets/duocromia.png", gabarito: "igual", ordem: 1 },
  ];

  for (const asset of assets) {
    await prisma.asset.create({ data: asset });
  }

  console.log("Seed completed successfully!");
  console.log("Admin login: admin@optilead.com / 123456");
  console.log("Ótica login: maria@visaoclara.com / 123456");
  console.log("Ótica login: joao@olhardigital.com / 123456");
  console.log("Test link: /teste/start/visao-clara");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
