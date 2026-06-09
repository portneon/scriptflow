import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import type { Project } from '../services/api';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface DashboardProps {
  projects: Project[];
  currentProjectId: string;
  username: string;
  onSelectProject: (id: string) => void;
  onCreateProject: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  projects,
  currentProjectId,
  username,
  onSelectProject,
  onCreateProject
}) => {
  
  // Weekly Productivity Chart Options & Data
  const chartData = {
    labels: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    datasets: [
      {
        label: 'Words Written',
        data: [1200, 2800, 800, 4100, 2100, 1500, 3500],
        backgroundColor: '#57579a',
        hoverBackgroundColor: '#9898e0',
        borderRadius: 8,
        borderWidth: 0
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        callbacks: {
          label: (context: any) => `${context.raw} words`
        }
      }
    },
    scales: {
      x: {
        grid: {
          display: false
        },
        ticks: {
          color: '#777681',
          font: {
            family: 'Geist',
            size: 10
          }
        }
      },
      y: {
        grid: {
          color: 'rgba(119, 118, 129, 0.1)'
        },
        ticks: {
          color: '#777681',
          font: {
            family: 'Geist',
            size: 10
          }
        }
      }
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto mt-24 px-4 pb-20 select-none">
      
      {/* Hero Stats / Welcome Section */}
      <section className="mb-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h2 className="font-display text-5xl font-light text-on-surface">Welcome back, {username}.</h2>
            <p className="font-body-lg text-lg text-secondary/70 mt-1">
              You have {projects.length} active draft{projects.length !== 1 && 's'} in your workspace.
            </p>
          </div>
          <div className="flex gap-4">
            <div className="glass-island bg-white/30 dark:bg-black/20 px-6 py-4 rounded-xl text-center border border-outline-variant/20">
              <span className="block font-display text-3xl font-light text-primary dark:text-primary-fixed-dim">12.4k</span>
              <span className="font-label-sm text-[10px] text-secondary/60 font-bold uppercase tracking-wider">WORDS THIS WEEK</span>
            </div>
            <div className="glass-island bg-white/30 dark:bg-black/20 px-6 py-4 rounded-xl text-center border border-outline-variant/20">
              <span className="block font-display text-3xl font-light text-primary dark:text-primary-fixed-dim">82%</span>
              <span className="font-label-sm text-[10px] text-secondary/60 font-bold uppercase tracking-wider">FLOW STATE SCORE</span>
            </div>
          </div>
        </div>
      </section>

      {/* Projects Grid */}
      <section className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-headline-md text-xl font-bold text-on-surface">Recent Projects</h3>
          <div className="flex items-center gap-2">
            <button className="p-2 text-primary bg-primary/10 rounded-lg material-symbols-outlined text-[20px]">grid_view</button>
            <button className="p-2 text-outline hover:bg-secondary/5 rounded-lg material-symbols-outlined text-[20px]">list</button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          
          {/* Projects lists */}
          {projects.map(proj => (
            <div 
              key={proj.id}
              onClick={() => onSelectProject(proj.id)}
              className={`bg-surface-container-high dark:bg-white/5 rounded-xl overflow-hidden group hover:shadow-lg transition-all duration-500 cursor-pointer border border-outline-variant/10 ${
                proj.id === currentProjectId ? 'ring-2 ring-primary/40' : ''
              }`}
            >
              <div className="aspect-[4/3] relative overflow-hidden bg-surface-container/60">
                <img 
                  alt="Script preview" 
                  className="w-full h-full object-cover grayscale opacity-60 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700" 
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBeN01u7_ZegVVRbMeGzkN9pvqOZZYC1KbAeDK0Z1q9akKAF_J_3Fq8GZ2fO7nj8IxcebT6NaBCScrCRt3v-R4nxFL_G5zYgvfJ9JahrgFK2E_avcH-F0RP78OBvrqDTreJyUD2rAkWH1tosfSg_2rAoKBJX9aYIIa29Jw6TXW3je93Y9PpeIKo40h1mZgvPQ7_li8vTErC-0pkV2PSdMhaIRyUkkjONOiBi822iOnb7FaYGnOTd5YQhAI8UpUCd7pO-q4w8VNbcijM" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-white/80 to-transparent dark:from-black/60 dark:to-transparent" />
                <div className="absolute bottom-4 left-4">
                  <span className="bg-primary/20 text-primary dark:text-primary-fixed-dim px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest mb-1 inline-block">Draft</span>
                </div>
              </div>
              <div className="p-6 bg-white/40 dark:bg-black/10">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-headline-md text-base font-bold text-on-surface group-hover:text-primary dark:group-hover:text-primary-fixed-dim transition-colors">
                    {proj.title}
                  </h4>
                  <button className="material-symbols-outlined text-outline hover:text-primary">more_vert</button>
                </div>
                <p className="font-body-md text-xs text-secondary/80 line-clamp-2 mb-4 leading-relaxed">
                  {proj.fountainText ? proj.fountainText.substring(0, 120) + '...' : 'Empty screenplay draft.'}
                </p>
                <div className="flex items-center justify-between border-t border-outline-variant/10 pt-4">
                  <div className="flex items-center gap-1 text-[11px] text-secondary/60">
                    <span className="material-symbols-outlined text-sm">schedule</span>
                    Edited {new Date(proj.lastModified).toLocaleDateString()}
                  </div>
                  <div className="flex -space-x-2">
                    <div className="w-6 h-6 rounded-full bg-primary/20 border-2 border-white dark:border-zinc-800 flex items-center justify-center text-[10px] font-bold text-primary dark:text-primary-fixed-dim">A</div>
                    <div className="w-6 h-6 rounded-full bg-secondary-container border-2 border-white dark:border-zinc-800 flex items-center justify-center text-[10px] font-bold text-secondary">M</div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Add New Project Card */}
          <div 
            onClick={onCreateProject}
            className="border-2 border-dashed border-primary/20 rounded-xl flex flex-col items-center justify-center p-8 min-h-[300px] group hover:border-primary/40 hover:bg-primary/5 transition-all duration-500 cursor-pointer"
          >
            <div className="w-16 h-16 rounded-full bg-primary/5 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-primary text-3xl">add_circle</span>
            </div>
            <h4 className="font-headline-md text-lg font-bold text-primary">Start New Project</h4>
            <p className="font-label-md text-xs text-secondary/60 text-center mt-1">Blank script, Stage play, or Podcast</p>
          </div>
        </div>
      </section>

      {/* Bento Activity Section */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-island bg-white/40 dark:bg-white/5 p-6 rounded-xl border border-outline-variant/20">
          <h3 className="font-headline-md text-lg font-bold text-on-surface mb-6">Writing Productivity</h3>
          <div className="h-48 relative">
            <Bar data={chartData} options={chartOptions} />
          </div>
        </div>
        <div className="glass-island bg-primary/5 dark:bg-primary/10 p-6 rounded-xl border border-outline-variant/20 flex flex-col justify-center items-center text-center">
          <span className="material-symbols-outlined text-5xl text-primary dark:text-primary-fixed-dim mb-4" style={{ fontVariationSettings: "'FILL' 1" }}>
            workspace_premium
          </span>
          <h4 className="font-headline-md text-lg font-bold text-primary dark:text-primary-fixed-dim">Pro Tip</h4>
          <p className="font-body-md text-xs text-secondary/80 leading-relaxed mt-2 max-w-[240px]">
            Use "Focus Mode" to hide all interface elements except your text for ultimate deep work.
          </p>
          <button className="mt-4 text-xs text-primary dark:text-primary-fixed-dim font-bold hover:underline">
            Try it now
          </button>
        </div>
      </section>
    </div>
  );
};
