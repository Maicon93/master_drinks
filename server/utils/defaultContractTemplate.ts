/** Text of the contract of the company, word for word. Only what changes from event to event became a field. Visible to the user, hence in Portuguese. */
export const defaultContractTemplate = `# CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE BAR E COQUETELARIA
## Instrumento Particular de Prestação de Serviços para Evento

Pelo presente instrumento particular, as partes abaixo qualificadas têm entre si justo e contratado o presente *Contrato de Prestação de Serviços de Bar*, que se regerá pelas cláusulas e condições seguintes:

### 1. DAS PARTES CONTRATANTES

{{se cliente empresa}}
> *CONTRATANTE:* *{{cliente_maiusculas}}*, pessoa jurídica de direito privado, inscrita no CNPJ sob o nº *{{cliente_documento}}*, com escritório na {{cliente_endereco}}, neste ato representada por seu representante legal *{{cliente_representante}}*, inscrito no CPF sob o nº *{{cliente_representante_cpf}}*.
{{fim}}
{{se cliente pessoa física}}
> *CONTRATANTE:* *{{cliente_maiusculas}}*, pessoa física, inscrita no CPF sob o nº *{{cliente_documento}}*, residente e domiciliada na {{cliente_endereco}}.
{{fim}}

> *CONTRATADO:* *{{empresa_maiusculas}}*, pessoa jurídica de direito privado, inscrita no CNPJ sob o nº *{{empresa_documento}}*, situada na {{empresa_endereco}}, neste ato representada por seu representante legal *{{empresa_representante}}*, inscrito no CPF sob o nº *{{empresa_representante_cpf}}*.

### 2. DO OBJETO E ESPECIFICAÇÕES DO SERVIÇO

*Cláusula 2.1.* O presente contrato tem por objeto a prestação de serviços especializados de bar, preparo e serviço de coquetéis e bebidas pela *CONTRATADA* em favor da *CONTRATANTE*, conforme as especificações detalhadas abaixo:

| Item / Especificação | Detalhamento Contratado
| Público Estimado | Estimativa de {{pessoas_extenso}}.
| Cardápio de Drinks | {{drinks}}.
| Horário de Execução | {{horario}} (duração de {{duracao}} de serviço).
| Equipe Inclusa | {{barmen}} para preparo dos drinks{{se garçom}} e {{garcons}}{{fim}}{{se garçom e chopp}} para servir chopp{{fim}}.
| Data e Local do Evento | {{data_evento}} — {{local_evento}}.

### 3. DO VALOR E CONDIÇÕES DE PAGAMENTO

*Cláusula 3.1.* Pelos serviços descritos na Cláusula 2ª, a *CONTRATANTE* pagará à *CONTRATADA* o valor total de *{{valor}} ({{valor_extenso}})*.

*Cláusula 3.2.* O pagamento será efetuado da seguinte forma: {{pagamento}}.

### 4. DAS OBRIGAÇÕES DAS PARTES

*Cláusula 4.1.* Constituem obrigações da *CONTRATADA*:
- Fornecer os insumos necessários ao preparo dos drinks contratados ({{drinks}}) em quantidade compatível com a estimativa de {{convidados}} e o período de {{duracao_extenso}};
- Disponibilizar pontualmente no local do evento a equipe composta por {{barmen}}{{se garçom}} e {{garcons}}{{fim}}{{se chopp e um garçom}} destinado ao serviço de chopp{{fim}}{{se chopp e vários garçons}} destinados ao serviço de chopp{{fim}}, {{se uma pessoa na equipe}}devidamente uniformizado e capacitado{{senão}}devidamente uniformizados e capacitados{{fim}};
- Zelar pela higiene, organização e limpeza da área de trabalho do bar durante e ao término do período contratado.

*Cláusula 4.2.* Constituem obrigações da *CONTRATANTE*:
- Efetuar o pagamento no valor e condições estabelecidas na Cláusula 3ª;
- Disponibilizar espaço físico adequado no local do evento para instalação da estrutura do bar{{se chopp}} e ponto de serviço de chopp{{fim}}, garantindo acesso prévio à equipe da *CONTRATADA* para montagem{{se chopp e garçom}};{{senão}}.{{fim}}
{{se chopp e um garçom}}
- Disponibilizar o chopp e a respectiva chopeira/estrutura para que o garçom contratado realize o serviço, salvo ajuste diverso entre as partes.
{{fim}}
{{se chopp e vários garçons}}
- Disponibilizar o chopp e a respectiva chopeira/estrutura para que os garçons contratados realizem o serviço, salvo ajuste diverso entre as partes.
{{fim}}

### 5. DAS DISPOSIÇÕES GERAIS E FORO

*Cláusula 5.1.* Eventuais horas adicionais ou acréscimos no número de convidados acima da estimativa de {{pessoas}} deverão ser previamente alinhados entre as partes mediante ajuste proporcional de valores.

*Cláusula 5.2.* Para dirimir quaisquer controvérsias oriundas deste contrato, as partes elegem o foro da Comarca de Pinhalzinho/SC, renunciando a qualquer outro, por mais privilegiado que seja.

E, por estarem assim justas e contratadas, assinam o presente instrumento em 02 (duas) vias de igual teor e forma.

>> {{cidade_assinatura}}, {{data_assinatura}}.

Assinaturas: CONTRATANTE | CONTRATADO

Rodapé: Contrato de Prestação de Serviços de Bar — {{cliente}} & Master Drink’s | Page {{pagina}} of {{paginas}}
`
