// careerData.js - Comprehensive Engineering Career Database

const allBranches = {
    'Computer Science': {
        icon: 'fas fa-laptop-code',
        color: 'from-blue-500/20 to-cyan-500/20',
        careers: {
            'Software Development': {
                skills: ['Java/Python', 'Data Structures', 'Algorithms', 'OOP', 'Git', 'SDLC', 'Web Technologies'],
                projects: [
                    'Library Management System',
                    'E-commerce Platform',
                    'Chat Application',
                    'Task Manager App',
                    'Portfolio Website'
                ],
                resources: [
                    {name: 'FreeCodeCamp', url: 'https://freecodecamp.org', free: true},
                    {name: 'GeeksforGeeks', url: 'https://geeksforgeeks.org', free: true},
                    {name: 'LeetCode', url: 'https://leetcode.com', free: true},
                    {name: 'Coursera - Algorithms', url: 'https://coursera.org/learn/algorithms-part1', free: false},
                    {name: 'The Odin Project', url: 'https://theodinproject.com', free: true}
                ],
                timeline: '6-12 months for job readiness',
                salary: '₹6-20 LPA (India) • $70k-150k (US)',
                companies: ['Google', 'Microsoft', 'Amazon', 'Adobe', 'Flipkart'],
                demand: 'Very High',
                difficulty: 'Medium'
            },
            'Data Science': {
                skills: ['Python/R', 'Statistics', 'Machine Learning', 'SQL', 'Data Visualization', 'Pandas'],
                projects: [
                    'Stock Price Prediction',
                    'Customer Segmentation',
                    'Sentiment Analysis',
                    'COVID-19 Data Analysis',
                    'Recommendation System'
                ],
                resources: [
                    {name: 'Kaggle Learn', url: 'https://kaggle.com/learn', free: true},
                    {name: 'Coursera DS', url: 'https://coursera.org/specializations/jhu-data-science', free: false},
                    {name: 'fast.ai', url: 'https://fast.ai', free: true},
                    {name: 'Towards Data Science', url: 'https://towardsdatascience.com', free: true},
                    {name: 'DataCamp', url: 'https://datacamp.com', free: false}
                ],
                timeline: '8-15 months for job readiness',
                salary: '₹8-25 LPA (India) • $90k-180k (US)',
                companies: ['IBM', 'Facebook', 'Netflix', 'Uber', 'JPMorgan'],
                demand: 'Very High',
                difficulty: 'Hard'
            },
            'Cybersecurity': {
                skills: ['Network Security', 'Ethical Hacking', 'Cryptography', 'Linux', 'Security Tools'],
                projects: [
                    'Vulnerability Scanner',
                    'Password Strength Analyzer',
                    'Network Monitor',
                    'Malware Analysis',
                    'Security Audit Tool'
                ],
                resources: [
                    {name: 'TryHackMe', url: 'https://tryhackme.com', free: true},
                    {name: 'Cybrary', url: 'https://cybrary.it', free: true},
                    {name: 'HackTheBox', url: 'https://hackthebox.eu', free: true},
                    {name: 'CompTIA Security+', url: 'https://comptia.org/certifications/security', free: false},
                    {name: 'SANS Institute', url: 'https://sans.org', free: false}
                ],
                timeline: '9-18 months for job readiness',
                salary: '₹7-22 LPA (India) • $80k-160k (US)',
                companies: ['CrowdStrike', 'Palo Alto', 'Check Point', 'Cisco', 'Quick Heal'],
                demand: 'Extremely High',
                difficulty: 'Hard'
            },
            'AI/ML Engineer': {
                skills: ['Python', 'TensorFlow/PyTorch', 'Deep Learning', 'NLP', 'Computer Vision'],
                projects: [
                    'Chatbot with NLP',
                    'Image Recognition System',
                    'Recommendation Engine',
                    'Stock Market Predictor',
                    'Autonomous Vehicle Simulator'
                ],
                resources: [
                    {name: 'DeepLearning.AI', url: 'https://deeplearning.ai', free: false},
                    {name: 'MIT OpenCourseWare AI', url: 'https://ocw.mit.edu/courses/6-034-artificial-intelligence-fall-2010/', free: true},
                    {name: 'Google AI Education', url: 'https://ai.google/education', free: true},
                    {name: 'fast.ai', url: 'https://fast.ai', free: true},
                    {name: 'Coursera ML', url: 'https://coursera.org/learn/machine-learning', free: false}
                ],
                timeline: '9-18 months for job readiness',
                salary: '₹10-30 LPA (India) • $100k-200k (US)',
                companies: ['OpenAI', 'NVIDIA', 'Tesla', 'DeepMind', 'IBM Watson'],
                demand: 'Extremely High',
                difficulty: 'Very Hard'
            }
        }
    },
    
    'Electronics & Communication': {
        icon: 'fas fa-microchip',
        color: 'from-purple-500/20 to-pink-500/20',
        careers: {
            'VLSI Design': {
                skills: ['Verilog/VHDL', 'Digital Design', 'CMOS', 'EDA Tools', 'ASIC Design'],
                projects: [
                    'ALU Design Implementation',
                    'Memory Controller',
                    'FPGA-based Project',
                    'RISC Processor Design',
                    'Clock Tree Synthesis'
                ],
                resources: [
                    {name: 'NPTEL VLSI', url: 'https://nptel.ac.in/courses/117/105/117105079/', free: true},
                    {name: 'Coursera VLSI', url: 'https://coursera.org/learn/vlsi-cad', free: false},
                    {name: 'ASIC World', url: 'http://asic-world.com', free: true},
                    {name: 'VLSI Universe', url: 'https://vlsipro.com', free: true},
                    {name: 'IEEE VLSI', url: 'https://ieee.org/society/vlsi', free: false}
                ],
                timeline: '5-10 months for job readiness',
                salary: '₹8-30 LPA (India) • $100k-200k (US)',
                companies: ['Intel', 'AMD', 'Qualcomm', 'Broadcom', 'NVIDIA'],
                demand: 'High',
                difficulty: 'Hard'
            },
            'Embedded Systems': {
                skills: ['C/C++', 'Microcontrollers', 'RTOS', 'PCB Design', 'ARM Architecture'],
                projects: [
                    'Smart Home System',
                    'Drone Controller',
                    'IoT Weather Station',
                    'Robot Control System',
                    'Automotive ECU'
                ],
                resources: [
                    {name: 'Embedded.com', url: 'https://embedded.com', free: true},
                    {name: 'FreeRTOS', url: 'https://freertos.org', free: true},
                    {name: 'Arduino Projects', url: 'https://create.arduino.cc/projecthub', free: true},
                    {name: 'Raspberry Pi Projects', url: 'https://raspberrypi.org/projects', free: true},
                    {name: 'Embedded Systems MOOC', url: 'https://edx.org/course/embedded-systems', free: false}
                ],
                timeline: '6-12 months for job readiness',
                salary: '₹6-18 LPA (India) • $80k-150k (US)',
                companies: ['Texas Instruments', 'ARM', 'Raspberry Pi', 'STMicro', 'NXP'],
                demand: 'High',
                difficulty: 'Medium-Hard'
            },
            'Telecommunications': {
                skills: ['Networking', '5G/6G', 'Signal Processing', 'Wireless Comm', 'Protocols'],
                projects: [
                    'Network Simulator',
                    'Signal Analyzer',
                    'Protocol Implementation',
                    'IoT Communication System',
                    'Satellite Comm Simulator'
                ],
                resources: [
                    {name: 'IEEE Comm Society', url: 'https://comsoc.org', free: false},
                    {name: 'Cisco Networking', url: 'https://netacad.com', free: true},
                    {name: '3GPP Standards', url: 'https://3gpp.org', free: true},
                    {name: 'NPTEL Telecom', url: 'https://nptel.ac.in/courses/117/105/117105134/', free: true},
                    {name: 'GSMA', url: 'https://gsma.com', free: true}
                ],
                timeline: '7-14 months for job readiness',
                salary: '₹5-15 LPA (India) • $70k-130k (US)',
                companies: ['Nokia', 'Ericsson', 'Huawei', 'Jio', 'Airtel'],
                demand: 'Medium-High',
                difficulty: 'Medium'
            }
        }
    },
    
    'Mechanical Engineering': {
        icon: 'fas fa-cogs',
        color: 'from-green-500/20 to-emerald-500/20',
        careers: {
            'Automotive Design': {
                skills: ['CAD/CAM', 'SolidWorks', 'Thermodynamics', 'Vehicle Dynamics', 'ANSYS'],
                projects: [
                    'Engine Design Analysis',
                    'Suspension System Design',
                    'Aerodynamic Study',
                    'Braking System Design',
                    'Vehicle Chassis Design'
                ],
                resources: [
                    {name: 'SAE International', url: 'https://sae.org', free: false},
                    {name: 'AutoDesk Learning', url: 'https://autodesk.com/learn', free: true},
                    {name: 'MIT Vehicle Design', url: 'https://ocw.mit.edu/courses/2-00aj-exploring-sea-space-earth-fundamentals-of-engineering-design-spring-2009/', free: true},
                    {name: 'SolidWorks Tutorials', url: 'https://solidworks.com/sw/support/training.htm', free: true},
                    {name: 'ANSYS Learning', url: 'https://ansys.com/training-center', free: true}
                ],
                timeline: '6-12 months for job readiness',
                salary: '₹5-18 LPA (India) • $70k-140k (US)',
                companies: ['Tesla', 'Toyota', 'BMW', 'Ford', 'Tata Motors'],
                demand: 'High',
                difficulty: 'Medium-Hard'
            },
            'Robotics': {
                skills: ['ROS', 'Control Systems', 'CAD', 'Python/C++', 'Sensors & Actuators'],
                projects: [
                    'Robotic Arm Control',
                    'Autonomous Vehicle',
                    'Drone Swarm Control',
                    'Industrial Robot',
                    'Humanoid Robot'
                ],
                resources: [
                    {name: 'ROS Wiki', url: 'https://wiki.ros.org', free: true},
                    {name: 'Robot Ignite Academy', url: 'https://robotigniteacademy.com', free: false},
                    {name: 'ETHZ Robotics', url: 'https://asl.ethz.ch/education/lectures.html', free: true},
                    {name: 'Coursera Robotics', url: 'https://coursera.org/specializations/modernrobotics', free: false},
                    {name: 'MIT OpenCourseWare Robotics', url: 'https://ocw.mit.edu/courses/6-141-robotics-science-and-systems-i-fall-2016/', free: true}
                ],
                timeline: '8-16 months for job readiness',
                salary: '₹6-20 LPA (India) • $80k-160k (US)',
                companies: ['Boston Dynamics', 'ABB', 'KUKA', 'iRobot', 'Fanuc'],
                demand: 'Very High',
                difficulty: 'Hard'
            },
            'HVAC Design': {
                skills: ['Heat Transfer', 'Fluid Mechanics', 'Energy Analysis', 'Revit', 'ASHRAE Standards'],
                projects: [
                    'Building HVAC Design',
                    'Energy Audit System',
                    'Solar Heating System',
                    'Refrigeration System',
                    'Ventilation System Design'
                ],
                resources: [
                    {name: 'ASHRAE', url: 'https://ashrae.org', free: false},
                    {name: 'Carrier University', url: 'https://carrier.com/carrier-university/', free: true},
                    {name: 'EnergyPlus', url: 'https://energyplus.net', free: true},
                    {name: 'Revit Tutorials', url: 'https://autodesk.com/products/revit/learn', free: true},
                    {name: 'HVAC Design Guide', url: 'https://ashrae.org/technical-resources/bookstore/hvac-design-guide', free: false}
                ],
                timeline: '5-10 months for job readiness',
                salary: '₹4-12 LPA (India) • $60k-110k (US)',
                companies: ['Carrier', 'Trane', 'Daikin', 'Johnson Controls', 'Voltas'],
                demand: 'Medium',
                difficulty: 'Medium'
            }
        }
    },
    
    'Civil Engineering': {
        icon: 'fas fa-building',
        color: 'from-yellow-500/20 to-amber-500/20',
        careers: {
            'Structural Engineering': {
                skills: ['STAAD Pro', 'ETABS', 'Concrete Design', 'Steel Design', 'Earthquake Engineering'],
                projects: [
                    'Bridge Design Analysis',
                    'Building Structure Design',
                    'Earthquake Resistance Study',
                    'Retaining Wall Design',
                    'Foundation Design'
                ],
                resources: [
                    {name: 'ASCE', url: 'https://asce.org', free: false},
                    {name: 'CSI Software', url: 'https://csiamerica.com/education', free: true},
                    {name: 'NPTEL Structures', url: 'https://nptel.ac.in/courses/105/101/105101087/', free: true},
                    {name: 'Structural Engineering Institute', url: 'https://seiinstitute.org', free: true},
                    {name: 'AISC Design Guides', url: 'https://aisc.org/engineering/design-resources', free: true}
                ],
                timeline: '7-14 months for job readiness',
                salary: '₹4-15 LPA (India) • $65k-130k (US)',
                companies: ['AECOM', 'Jacobs', 'Fluor', 'Bechtel', 'Larsen & Toubro'],
                demand: 'Medium-High',
                difficulty: 'Medium-Hard'
            },
            'Construction Management': {
                skills: ['Primavera', 'MS Project', 'Cost Estimation', 'Site Planning', 'Risk Management'],
                projects: [
                    'Project Scheduling Plan',
                    'Budget Planning System',
                    'Risk Analysis Report',
                    'Construction Site Plan',
                    'Quality Control System'
                ],
                resources: [
                    {name: 'PMI Construction', url: 'https://pmi.org/industries/construction', free: true},
                    {name: 'Oracle Primavera', url: 'https://oracle.com/primavera', free: true},
                    {name: 'Construction Institute', url: 'https://construction-institute.org', free: true},
                    {name: 'Coursera Construction', url: 'https://coursera.org/learn/construction-management', free: false},
                    {name: 'Buildertrend', url: 'https://buildertrend.com', free: false}
                ],
                timeline: '6-12 months for job readiness',
                salary: '₹5-16 LPA (India) • $70k-140k (US)',
                companies: ['Turner Construction', 'Balfour Beatty', 'Skanska', 'L&T', 'Shapoorji Pallonji'],
                demand: 'High',
                difficulty: 'Medium'
            },
            'Environmental Engineering': {
                skills: ['Water Treatment', 'Waste Management', 'Environmental Impact', 'GIS', 'Hydrology'],
                projects: [
                    'Water Treatment Plant Design',
                    'Waste Recycling System',
                    'Pollution Control Study',
                    'Environmental Impact Assessment',
                    'Sustainable Building Design'
                ],
                resources: [
                    {name: 'EPA Resources', url: 'https://epa.gov/learn-resources', free: true},
                    {name: 'AWWA', url: 'https://awwa.org', free: false},
                    {name: 'Environmental Science.org', url: 'https://environmentalscience.org', free: true},
                    {name: 'NPTEL Environment', url: 'https://nptel.ac.in/courses/105/104/105104111/', free: true},
                    {name: 'WHO Water Quality', url: 'https://who.int/water_sanitation_health', free: true}
                ],
                timeline: '6-12 months for job readiness',
                salary: '₹4-14 LPA (India) • $60k-120k (US)',
                companies: ['CH2M Hill', 'Tetra Tech', 'AECOM', 'Arcadis', 'Black & Veatch'],
                demand: 'Growing',
                difficulty: 'Medium'
            }
        }
    },
    
    'Electrical Engineering': {
        icon: 'fas fa-bolt',
        color: 'from-red-500/20 to-orange-500/20',
        careers: {
            'Power Systems': {
                skills: ['MATLAB', 'ETAP', 'Power Electronics', 'Smart Grid', 'Renewable Energy'],
                projects: [
                    'Grid Stability Analysis',
                    'Renewable Integration Study',
                    'Transformer Design',
                    'Power System Protection',
                    'Microgrid Design'
                ],
                resources: [
                    {name: 'IEEE Power & Energy', url: 'https://ieee-pes.org', free: false},
                    {name: 'MATLAB Onramp', url: 'https://mathworks.com/learn/tutorials/matlab-onramp.html', free: true},
                    {name: 'NPTEL Power Systems', url: 'https://nptel.ac.in/courses/108/105/108105063/', free: true},
                    {name: 'ETAP Tutorials', url: 'https://etap.com/training', free: true},
                    {name: 'Power World Simulator', url: 'https://powerworld.com', free: true}
                ],
                timeline: '6-12 months for job readiness',
                salary: '₹5-16 LPA (India) • $70k-140k (US)',
                companies: ['Siemens', 'GE Power', 'ABB', 'Schneider Electric', 'BHEL'],
                demand: 'High',
                difficulty: 'Medium-Hard'
            },
            'Renewable Energy': {
                skills: ['Solar Design', 'Wind Energy', 'Energy Storage', 'Smart Grid', 'Power Electronics'],
                projects: [
                    'Solar Farm Design',
                    'Wind Turbine Analysis',
                    'Energy Storage System',
                    'Microgrid Implementation',
                    'Hybrid Energy System'
                ],
                resources: [
                    {name: 'NREL Learning', url: 'https://nrel.gov/education-training.html', free: true},
                    {name: 'IRENA', url: 'https://irena.org/education', free: true},
                    {name: 'Solar Energy International', url: 'https://solarenergy.org', free: true},
                    {name: 'Coursera Renewable', url: 'https://coursera.org/learn/renewable-energy', free: false},
                    {name: 'Wind Energy Foundation', url: 'https://windenergyfoundation.org', free: true}
                ],
                timeline: '7-14 months for job readiness',
                salary: '₹6-18 LPA (India) • $80k-150k (US)',
                companies: ['First Solar', 'Vestas', 'Sunnova', 'Enphase', 'Suzlon'],
                demand: 'Very High',
                difficulty: 'Medium'
            },
            'Control Systems': {
                skills: ['MATLAB/Simulink', 'PLC Programming', 'PID Control', 'Industrial Automation', 'Robotics'],
                projects: [
                    'PID Controller Design',
                    'PLC Program Development',
                    'Industrial Robot Control',
                    'Process Automation',
                    'SCADA System Design'
                ],
                resources: [
                    {name: 'MathWorks Control', url: 'https://mathworks.com/solutions/control-systems.html', free: true},
                    {name: 'PLC Academy', url: 'https://plcacademy.com', free: true},
                    {name: 'Control Tutorials', url: 'https://ctms.engin.umich.edu', free: true},
                    {name: 'ISA', url: 'https://isa.org', free: false},
                    {name: 'NPTEL Control', url: 'https://nptel.ac.in/courses/108/106/108106025/', free: true}
                ],
                timeline: '6-12 months for job readiness',
                salary: '₹5-17 LPA (India) • $75k-145k (US)',
                companies: ['Rockwell Automation', 'Siemens', 'Mitsubishi', 'Omron', 'Honeywell'],
                demand: 'High',
                difficulty: 'Hard'
            }
        }
    },
    
    'Chemical Engineering': {
        icon: 'fas fa-flask',
        color: 'from-cyan-500/20 to-blue-500/20',
        careers: {
            'Process Engineering': {
                skills: ['Aspen Plus', 'HYSYS', 'Process Design', 'Safety Analysis', 'Chemical Kinetics'],
                projects: [
                    'Chemical Plant Design',
                    'Process Optimization Study',
                    'Safety System Design',
                    'Reactor Design',
                    'Distillation Column Design'
                ],
                resources: [
                    {name: 'AIChE', url: 'https://aiche.org', free: false},
                    {name: 'AspenTech Training', url: 'https://aspentech.com/training', free: true},
                    {name: 'NPTEL Chemical', url: 'https://nptel.ac.in/courses/103/106/103106113/', free: true},
                    {name: 'Chemical Engineering World', url: 'https://chemicalengineeringworld.com', free: true},
                    {name: 'Coursera Process Design', url: 'https://coursera.org/learn/chemical-process-design', free: false}
                ],
                timeline: '7-14 months for job readiness',
                salary: '₹6-18 LPA (India) • $80k-150k (US)',
                companies: ['Dow', 'BASF', 'DuPont', 'Shell', 'Reliance Industries'],
                demand: 'High',
                difficulty: 'Hard'
            },
            'Petroleum Engineering': {
                skills: ['Reservoir Engineering', 'Drilling', 'Production', 'Petroleum Geology', 'Well Design'],
                projects: [
                    'Reservoir Simulation',
                    'Well Design Analysis',
                    'Production Optimization',
                    'Oil Field Development',
                    'Enhanced Oil Recovery'
                ],
                resources: [
                    {name: 'SPE', url: 'https://spe.org', free: false},
                    {name: 'Oil & Gas Journal', url: 'https://ogj.com', free: true},
                    {name: 'PetroSkills', url: 'https://petroskills.com', free: false},
                    {name: 'NPTEL Petroleum', url: 'https://nptel.ac.in/courses/101/104/101104069/', free: true},
                    {name: 'Schlumberger Learning', url: 'https://slb.com/learning-center', free: true}
                ],
                timeline: '8-16 months for job readiness',
                salary: '₹7-25 LPA (India) • $90k-180k (US)',
                companies: ['ExxonMobil', 'Chevron', 'BP', 'Saudi Aramco', 'ONGC'],
                demand: 'Medium-High',
                difficulty: 'Very Hard'
            },
            'Pharmaceuticals': {
                skills: ['Drug Formulation', 'GMP', 'Quality Control', 'Process Validation', 'Biotechnology'],
                projects: [
                    'Drug Manufacturing Process',
                    'Quality System Design',
                    'Validation Protocol',
                    'Bioreactor Design',
                    'Pharmaceutical Plant Design'
                ],
                resources: [
                    {name: 'FDA Training', url: 'https://fda.gov/training', free: true},
                    {name: 'ISPE', url: 'https://ispe.org', free: false},
                    {name: 'Pharmaceutical Engineering', url: 'https://pharmaceuticalengineering.org', free: true},
                    {name: 'Coursera Pharma', url: 'https://coursera.org/learn/pharmaceutical-industry', free: false},
                    {name: 'WHO GMP Guidelines', url: 'https://who.int/medicines/areas/quality_safety/quality_assurance/production/en/', free: true}
                ],
                timeline: '7-14 months for job readiness',
                salary: '₹6-20 LPA (India) • $85k-160k (US)',
                companies: ['Pfizer', 'Johnson & Johnson', 'Novartis', 'Roche', 'Sun Pharma'],
                demand: 'High',
                difficulty: 'Hard'
            }
        }
    }
};