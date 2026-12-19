/**
 * Assignly AI Engine — Deterministic Scoring System
 * Simulates AI-powered employee-task matching with individual & team recommendations
 */

const WEIGHTS = {
  skillMatch: 0.40,
  availability: 0.20,
  workloadBalance: 0.15,
  performance: 0.15,
  experience: 0.10,
};

export function calculateSkillMatch(employeeSkills, requiredSkills) {
  if (!requiredSkills || requiredSkills.length === 0) return 100;
  let totalMatch = 0;
  let matched = 0;
  for (const reqSkill of requiredSkills) {
    const empSkill = employeeSkills.find(s => s.name.toLowerCase() === reqSkill.toLowerCase());
    if (empSkill) {
      totalMatch += empSkill.proficiency;
      matched++;
    }
  }
  if (matched === 0) return 0;
  const coverageBonus = (matched / requiredSkills.length) * 100;
  const proficiencyAvg = totalMatch / matched;
  return Math.round((coverageBonus * 0.4) + (proficiencyAvg * 0.6));
}

export function calculateAvailabilityScore(employee) {
  return Math.min(100, employee.availability || 50);
}

export function calculateWorkloadScore(employee) {
  const workloadPct = employee.workload || 50;
  if (workloadPct <= 30) return 100;
  if (workloadPct <= 50) return 90;
  if (workloadPct <= 70) return 70;
  if (workloadPct <= 85) return 40;
  return 10;
}

export function calculatePerformanceScore(employee) {
  return employee.performance?.overall || 70;
}

export function calculateExperienceScore(employee, requiredSkills) {
  const base = Math.min(100, (employee.similarTasksCompleted || 0) * 25);
  const yearsBonus = Math.min(20, (employee.experience || 0) * 4);
  return Math.min(100, base + yearsBonus);
}

export function calculateMatchScore(employee, task) {
  const skillMatch = calculateSkillMatch(employee.skills, task.requiredSkills);
  const availability = calculateAvailabilityScore(employee);
  const workload = calculateWorkloadScore(employee);
  const performance = calculatePerformanceScore(employee);
  const experience = calculateExperienceScore(employee, task.requiredSkills);

  const finalScore = Math.round(
    skillMatch * WEIGHTS.skillMatch +
    availability * WEIGHTS.availability +
    workload * WEIGHTS.workloadBalance +
    performance * WEIGHTS.performance +
    experience * WEIGHTS.experience
  );

  return {
    finalScore: Math.min(99, finalScore),
    breakdown: {
      skillMatch,
      availability,
      workloadBalance: workload,
      performance,
      experience,
    },
  };
}

export function rankCandidates(employees, task) {
  const candidates = employees.map(emp => {
    const score = calculateMatchScore(emp, task);
    return {
      employee: emp,
      ...score,
      tags: generateTags(emp, score),
      explanation: generateExplanation(emp, task, score),
    };
  });
  return candidates.sort((a, b) => b.finalScore - a.finalScore);
}

function generateTags(employee, score) {
  const tags = [];
  if (score.breakdown.skillMatch >= 85) tags.push({ label: 'High Skill Match', type: 'positive' });
  if (score.breakdown.availability >= 80) tags.push({ label: 'Available', type: 'positive' });
  if (score.breakdown.workloadBalance >= 80) tags.push({ label: 'Low Workload', type: 'positive' });
  if (score.breakdown.workloadBalance < 50) tags.push({ label: 'High Workload', type: 'warning' });
  if (score.breakdown.experience >= 70) tags.push({ label: 'Experienced', type: 'positive' });
  if (score.breakdown.skillMatch < 60) tags.push({ label: 'Learning Curve', type: 'neutral' });
  return tags;
}

function generateExplanation(employee, task, score) {
  const reasons = [];
  if (score.breakdown.skillMatch >= 85) {
    const matchedSkills = task.requiredSkills.filter(rs => 
      employee.skills.some(es => es.name.toLowerCase() === rs.toLowerCase())
    );
    reasons.push(`Strong skill match — proficient in ${matchedSkills.slice(0, 3).join(', ')}.`);
  }
  if (score.breakdown.availability >= 80) {
    reasons.push(`Currently available with ${employee.availability}% capacity.`);
  }
  if (score.breakdown.workloadBalance >= 70) {
    reasons.push(`Balanced workload at ${employee.workload}% — can accommodate this task.`);
  }
  if (score.breakdown.performance >= 85) {
    reasons.push(`High performance track record with ${employee.performance.overall}% overall score.`);
  }
  if (employee.similarTasksCompleted > 0) {
    reasons.push(`Completed ${employee.similarTasksCompleted} similar tasks successfully.`);
  }
  if (reasons.length === 0) {
    reasons.push('Meets basic requirements for this task.');
  }
  return reasons;
}

export function analyzeTask(task) {
  const skills = task.requiredSkills || [];
  const hours = task.estimatedHours || 8;
  const priority = task.priority || 'Medium';
  
  let difficulty = 'Medium';
  if (skills.length >= 4 || hours > 30) difficulty = 'Hard';
  else if (skills.length <= 2 && hours <= 10) difficulty = 'Easy';

  const typeResult = determineAssignmentType(task);

  const urgency = priority === 'Critical' ? 'Immediate' : priority === 'High' ? 'High' : priority === 'Medium' ? 'Standard' : 'Low';

  return {
    extractedSkills: skills,
    difficulty,
    estimatedEffort: `${hours} hours`,
    priority,
    urgency,
    recommendedType: typeResult.type,
    typeConfidence: typeResult.confidence,
    typeReasoning: typeResult.reasoning,
    confidence: Math.min(95, 70 + skills.length * 5),
  };
}

/**
 * Determines whether a task should be assigned to an individual or a team
 */
export function determineAssignmentType(task) {
  const hours = task.estimatedHours || 8;
  const skills = task.requiredSkills || [];
  const priority = task.priority || 'Medium';

  let teamScore = 0;
  const reasoning = [];

  // Hours factor
  if (hours > 80) {
    teamScore += 40;
    reasoning.push(`High effort (${hours}h) strongly suggests team collaboration.`);
  } else if (hours > 40) {
    teamScore += 25;
    reasoning.push(`Moderate effort (${hours}h) may benefit from team distribution.`);
  } else if (hours > 24) {
    teamScore += 10;
    reasoning.push(`Effort level (${hours}h) is manageable by an individual.`);
  }

  // Skill diversity factor
  if (skills.length >= 5) {
    teamScore += 35;
    reasoning.push(`High skill diversity (${skills.length} skills) requires multiple specialists.`);
  } else if (skills.length >= 4) {
    teamScore += 20;
    reasoning.push(`Diverse skill set (${skills.length} skills) may benefit from specialization.`);
  } else if (skills.length >= 3) {
    teamScore += 8;
  }

  // Priority / deadline pressure
  if (priority === 'Critical') {
    teamScore += 15;
    reasoning.push('Critical priority — team assignment reduces delivery risk.');
  } else if (priority === 'High' && hours > 30) {
    teamScore += 10;
    reasoning.push('High priority with significant effort benefits from parallel work.');
  }

  const threshold = 40;
  const type = teamScore >= threshold ? 'team' : 'individual';
  const confidence = type === 'team'
    ? Math.min(95, 60 + teamScore)
    : Math.min(95, 60 + (threshold - teamScore) * 2);

  if (type === 'individual' && reasoning.length === 0) {
    reasoning.push('Task scope and skill requirements are well-suited for individual assignment.');
  }

  return { type, confidence, reasoning, teamScore };
}

/**
 * Generates multiple team composition options for a task
 */
export function generateTeamRecommendations(employees, task) {
  const skills = task.requiredSkills || [];
  
  // Map skills to expertise categories
  const expertiseSlots = skills.map(skill => ({
    skill,
    role: getExpertiseRole(skill),
  }));

  // Score all employees for each skill slot
  const slotCandidates = expertiseSlots.map(slot => {
    const ranked = employees
      .map(emp => {
        const empSkill = emp.skills.find(s => s.name.toLowerCase() === slot.skill.toLowerCase());
        const proficiency = empSkill ? empSkill.proficiency : 0;
        const workloadScore = calculateWorkloadScore(emp);
        const availScore = calculateAvailabilityScore(emp);
        return {
          employee: emp,
          proficiency,
          slotScore: proficiency * 0.5 + workloadScore * 0.25 + availScore * 0.25,
          role: slot.role,
          skill: slot.skill,
        };
      })
      .filter(c => c.proficiency > 0)
      .sort((a, b) => b.slotScore - a.slotScore);
    return { ...slot, candidates: ranked };
  });

  const teams = [];

  // Generate 3-member team (compact)
  const team3 = buildTeam(slotCandidates, employees, 3, task);
  if (team3) teams.push({ ...team3, label: 'Compact Team', description: 'Efficient team with combined expertise' });

  // Generate 4-member team (balanced)
  const team4 = buildTeam(slotCandidates, employees, 4, task);
  if (team4) teams.push({ ...team4, label: 'Balanced Team', description: 'Well-rounded team with good specialization' });

  // Generate 5-member team (full coverage)
  const team5 = buildTeam(slotCandidates, employees, 5, task);
  if (team5) teams.push({ ...team5, label: 'Full Coverage Team', description: 'Complete team with dedicated specialists' });

  return teams;
}

function buildTeam(slotCandidates, allEmployees, targetSize, task) {
  const selected = new Map(); // employeeId -> { employee, roles, totalScore }
  
  // First pass: assign best candidate per slot, avoiding duplicates when possible
  for (const slot of slotCandidates) {
    for (const cand of slot.candidates) {
      if (!selected.has(cand.employee.id)) {
        selected.set(cand.employee.id, {
          employee: cand.employee,
          roles: [slot.role],
          skills: [slot.skill],
          score: cand.slotScore,
        });
        break;
      } else if (selected.size < targetSize) {
        // Already selected, add role
        const existing = selected.get(cand.employee.id);
        if (!existing.roles.includes(slot.role)) {
          existing.roles.push(slot.role);
          existing.skills.push(slot.skill);
          existing.score = Math.max(existing.score, cand.slotScore);
        }
        break;
      }
    }
    if (selected.size >= targetSize) break;
  }

  // Fill remaining slots with best available employees
  if (selected.size < targetSize) {
    const remaining = allEmployees
      .filter(e => !selected.has(e.id))
      .map(emp => ({
        employee: emp,
        score: calculateMatchScore(emp, task).finalScore,
      }))
      .sort((a, b) => b.score - a.score);

    for (const r of remaining) {
      if (selected.size >= targetSize) break;
      selected.set(r.employee.id, {
        employee: r.employee,
        roles: [r.employee.title.split(' ')[0]],
        skills: [],
        score: r.score,
      });
    }
  }

  // Trim to target size
  const members = Array.from(selected.values()).slice(0, targetSize);
  if (members.length === 0) return null;

  // Calculate team metrics
  const teamScore = calculateTeamScore(members, task);
  
  // Suggest team lead
  const suggestedLead = suggestTeamLead(members);

  return {
    size: members.length,
    members: members.map(m => ({
      employeeId: m.employee.id,
      employee: m.employee,
      role: m.roles.join(' / '),
      skills: m.skills,
      individualScore: Math.round(m.score),
    })),
    ...teamScore,
    suggestedLead,
  };
}

/**
 * Calculates overall team score for a task
 */
export function calculateTeamScore(members, task) {
  const requiredSkills = task.requiredSkills || [];
  
  // Skill coverage
  const coveredSkills = new Set();
  for (const m of members) {
    for (const reqSkill of requiredSkills) {
      const has = m.employee.skills.some(s => s.name.toLowerCase() === reqSkill.toLowerCase());
      if (has) coveredSkills.add(reqSkill.toLowerCase());
    }
  }
  const skillCoverage = requiredSkills.length > 0
    ? Math.round((coveredSkills.size / requiredSkills.length) * 100)
    : 100;

  // Average workload
  const avgWorkload = Math.round(
    members.reduce((sum, m) => sum + (m.employee.workload || 50), 0) / members.length
  );

  // Average availability
  const avgAvailability = Math.round(
    members.reduce((sum, m) => sum + (m.employee.availability || 50), 0) / members.length
  );

  // Average performance
  const avgPerformance = Math.round(
    members.reduce((sum, m) => sum + (m.employee.performance?.overall || 70), 0) / members.length
  );

  // Overall score
  const overallScore = Math.min(99, Math.round(
    skillCoverage * 0.35 +
    (100 - avgWorkload) * 0.20 +
    avgAvailability * 0.20 +
    avgPerformance * 0.25
  ));

  // Risk level
  let riskLevel = 'Low';
  if (skillCoverage < 70 || avgWorkload > 80) riskLevel = 'High';
  else if (skillCoverage < 85 || avgWorkload > 65) riskLevel = 'Medium';

  return { overallScore, skillCoverage, avgWorkload, avgAvailability, avgPerformance, riskLevel };
}

/**
 * Suggests the most suitable team lead from team members
 */
export function suggestTeamLead(members) {
  let bestLead = null;
  let bestScore = -1;

  for (const m of members) {
    const emp = m.employee;
    const leadershipScore = emp.leadershipScore || 50;
    const experience = emp.experience || 1;
    const performance = emp.performance?.overall || 70;
    const availability = emp.availability || 50;

    const leadScore = leadershipScore * 0.40 + experience * 8 * 0.20 + performance * 0.25 + availability * 0.15;
    
    if (leadScore > bestScore) {
      bestScore = leadScore;
      bestLead = {
        employeeId: emp.id,
        employee: emp,
        leadScore: Math.round(leadScore),
        reasons: generateLeadReasons(emp),
      };
    }
  }

  return bestLead;
}

function generateLeadReasons(emp) {
  const reasons = [];
  if ((emp.leadershipScore || 0) >= 80) reasons.push('Strong leadership track record');
  if ((emp.experience || 0) >= 5) reasons.push(`${emp.experience} years of experience`);
  if ((emp.performance?.overall || 0) >= 88) reasons.push('Consistently high performance');
  if ((emp.availability || 0) >= 70) reasons.push('Good availability for coordination');
  if ((emp.similarTasksCompleted || 0) >= 3) reasons.push('Experience with similar projects');
  if (reasons.length === 0) reasons.push('Best available candidate for leadership role');
  return reasons;
}

function getExpertiseRole(skill) {
  const roleMap = {
    'react': 'Frontend Developer',
    'javascript': 'Frontend Developer',
    'typescript': 'Frontend Developer',
    'vue.js': 'Frontend Developer',
    'angular': 'Frontend Developer',
    'css': 'Frontend Developer',
    'd3.js': 'Data Visualization',
    'node.js': 'Backend Developer',
    'python': 'Backend Developer',
    'postgresql': 'Backend Developer',
    'mongodb': 'Backend Developer',
    'graphql': 'Backend Developer',
    'rest api': 'Backend Developer',
    'aws': 'Cloud/DevOps Engineer',
    'docker': 'Cloud/DevOps Engineer',
    'kubernetes': 'Cloud/DevOps Engineer',
    'ci/cd': 'DevOps Engineer',
    'devops': 'DevOps Engineer',
    'ui/ux design': 'UI/UX Designer',
    'figma': 'UI/UX Designer',
    'testing': 'QA Engineer',
    'machine learning': 'Data Scientist',
    'data analysis': 'Data Scientist',
    'agile': 'Project Coordinator',
    'scrum': 'Project Coordinator',
  };
  return roleMap[skill.toLowerCase()] || 'Specialist';
}

export function calculateRiskLevel(task) {
  if (!task.deadline || task.status === 'Completed') return 'Low';
  
  const now = new Date();
  const deadline = new Date(task.deadline);
  const daysRemaining = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
  const progressPct = task.progress || 0;
  const expectedProgress = Math.max(0, 100 - (daysRemaining / 14) * 100);
  
  if (daysRemaining < 0) return 'High';
  if (daysRemaining <= 2 && progressPct < 80) return 'High';
  if (daysRemaining <= 5 && progressPct < 50) return 'High';
  if (daysRemaining <= 7 && progressPct < 30) return 'Medium';
  if (progressPct < expectedProgress - 20) return 'Medium';
  return 'Low';
}

export function getRiskExplanation(task) {
  const risk = calculateRiskLevel(task);
  const now = new Date();
  const deadline = new Date(task.deadline);
  const daysRemaining = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
  
  if (risk === 'High') {
    if (daysRemaining < 0) return 'Task is past its deadline.';
    if (daysRemaining <= 2) return `Only ${daysRemaining} day(s) remaining with ${task.progress}% progress.`;
    return `Progress (${task.progress}%) is significantly behind schedule.`;
  }
  if (risk === 'Medium') {
    return `Progress may need attention — ${task.progress}% complete with ${daysRemaining} days remaining.`;
  }
  return 'Task is on track.';
}

export function simulateWhatIf(employee, task, employees) {
  const score = calculateMatchScore(employee, task);
  const newWorkload = Math.min(100, employee.workload + Math.round((task.estimatedHours / employee.capacity) * 100));
  const capacityRemaining = Math.max(0, 100 - newWorkload);
  
  let deadlineRisk = 'Low';
  if (newWorkload > 85) deadlineRisk = 'High';
  else if (newWorkload > 70) deadlineRisk = 'Medium';

  const deadlineSuccessProbability = Math.max(30, Math.min(98,
    score.finalScore * 0.4 + (100 - newWorkload) * 0.4 + employee.performance.timeliness * 0.2
  ));

  return {
    employee,
    matchScore: score.finalScore,
    projectedWorkload: newWorkload,
    capacityRemaining,
    deadlineSuccessProbability: Math.round(deadlineSuccessProbability),
    riskLevel: deadlineRisk,
    recommendation: deadlineRisk === 'High' 
      ? 'Not recommended — would overload this employee' 
      : deadlineRisk === 'Medium'
        ? 'Proceed with caution — monitor workload closely'
        : 'Recommended — good fit with balanced workload',
  };
}

/**
 * Formats milliseconds into a human-readable duration string
 */
export function formatDuration(ms) {
  if (!ms || ms <= 0) return '0h 0m';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

/**
 * Formats milliseconds into HH:MM:SS timer format
 */
export function formatTimer(ms) {
  if (!ms || ms <= 0) return '00:00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}
