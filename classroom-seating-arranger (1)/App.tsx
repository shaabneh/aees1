import React, { useState, useCallback, DragEvent } from 'react';
import { Student } from './types';
import { UserPlusIcon, UserGroupIcon, SortAlphaDownIcon, ShuffleIcon } from './components/Icons';

const TOTAL_SEATS = 30;

// Helper function to remove numbers and extra spaces from a name
const cleanStudentName = (name: string): string => {
  return name.replace(/[0-9]/g, '').replace(/\s+/g, ' ').trim();
};

// Helper function to format names, defined outside the component
const formatStudentName = (fullName: string): string => {
  if (!fullName) return '';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length > 1) {
    return `${parts[0]} ${parts[parts.length - 1]}`;
  }
  return fullName;
};

// Seat Component
interface SeatProps {
  student: Student | null;
  seatNumber: number;
  onDragStart: () => void;
  onDrop: () => void;
  onDragOver: (e: DragEvent<HTMLDivElement>) => void;
  onDragLeave: () => void;
  isBeingDraggedOver: boolean;
}

const Seat: React.FC<SeatProps> = ({ student, seatNumber, onDragStart, onDrop, onDragOver, onDragLeave, isBeingDraggedOver }) => {
  const handleDragStart = (e: DragEvent<HTMLDivElement>) => {
    if (student) {
        e.dataTransfer.effectAllowed = 'move';
        onDragStart();
    } else {
        e.preventDefault();
    }
  };
  
  const studentName = student ? formatStudentName(student.fullName) : 'مقعد فارغ';
  const seatColor = student ? 'bg-blue-100 border-blue-300' : 'bg-gray-100 border-gray-300';
  const textColor = student ? 'text-blue-800' : 'text-gray-500';
  const dragOverStyles = isBeingDraggedOver ? 'ring-4 ring-green-400 ring-offset-2' : '';

  return (
    <div
      draggable={!!student}
      onDragStart={handleDragStart}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      className={`relative flex items-center justify-center h-24 w-full rounded-lg border-2 shadow-md transition-all duration-200 ease-in-out cursor-move ${seatColor} ${textColor} ${dragOverStyles}`}
    >
      <div className="absolute top-1 right-1 text-xs bg-white/50 rounded-full px-2 py-0.5">{seatNumber}</div>
      <p className="text-center font-semibold p-2 break-words">{studentName}</p>
    </div>
  );
};

// Spacer Drop Zone Component
const SpacerDropZone: React.FC<{
    onDragOver: (e: DragEvent<HTMLDivElement>) => void;
    onDrop: () => void;
    onDragLeave: () => void;
    isBeingDraggedOver: boolean;
  }> = ({ onDragOver, onDrop, onDragLeave, isBeingDraggedOver }) => {
    return (
        <div
            onDragOver={onDragOver}
            onDrop={onDrop}
            onDragLeave={onDragLeave}
            className={`w-full h-24 mx-2 flex items-center justify-center rounded-lg transition-all duration-200 ${isBeingDraggedOver ? 'bg-green-100 border-2 border-dashed border-green-400' : 'bg-gray-50'}`}
        >
            {isBeingDraggedOver && <span className="text-sm text-green-600 text-center">أفلت هنا لإضافة مقعد</span>}
        </div>
    );
};


// Main App Component
const App: React.FC = () => {
  const [seats, setSeats] = useState<(Student | null)[]>(Array(TOTAL_SEATS).fill(null));
  const [thirdSeats, setThirdSeats] = useState<(Student | null)[]>(Array(5).fill(null));
  const [singleStudentName, setSingleStudentName] = useState('');
  const [bulkStudentNames, setBulkStudentNames] = useState('');
  
  const [draggedItem, setDraggedItem] = useState<{ type: 'main' | 'third'; index: number } | null>(null);
  const [dropTarget, setDropTarget] = useState<{ type: 'main' | 'third' | 'spacer'; index: number } | null>(null);


  const handleAddSingleStudent = useCallback(() => {
    const cleanedName = cleanStudentName(singleStudentName);
    if (!cleanedName) {
      setSingleStudentName('');
      return;
    }

    const firstEmptyIndex = seats.findIndex(seat => seat === null);
    if (firstEmptyIndex === -1) {
      alert('لا توجد مقاعد فارغة!');
      return;
    }

    const newSeats = [...seats];
    newSeats[firstEmptyIndex] = { id: Date.now(), fullName: cleanedName };
    setSeats(newSeats);
    setSingleStudentName('');
  }, [singleStudentName, seats]);

  const handleAddBulkStudents = useCallback(() => {
    const names = bulkStudentNames
      .trim()
      .split('\n')
      .map(name => cleanStudentName(name))
      .filter(name => name !== '');
      
    if (names.length === 0) {
      setBulkStudentNames('');
      return;
    }

    const emptySeatIndices = seats.map((seat, index) => seat === null ? index : -1).filter(index => index !== -1);
    
    if (names.length > emptySeatIndices.length) {
        alert(`يوجد ${names.length} اسم و ${emptySeatIndices.length} مقعد فارغ فقط.`);
    }
    
    const newSeats = [...seats];
    names.slice(0, emptySeatIndices.length).forEach((name, i) => {
        newSeats[emptySeatIndices[i]] = { id: Date.now() + i, fullName: name };
    });

    setSeats(newSeats);
    setBulkStudentNames('');
  }, [bulkStudentNames, seats]);
  
  const resetLayoutAndGetAllStudents = useCallback(() => {
    return [
        ...seats.filter((s): s is Student => s !== null),
        ...thirdSeats.filter((s): s is Student => s !== null),
    ];
  }, [seats, thirdSeats]);

  const handleSortAlphabetical = useCallback(() => {
    const students = resetLayoutAndGetAllStudents();
    students.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ar'));
    
    const newSeats = Array(TOTAL_SEATS).fill(null);
    students.forEach((student, index) => {
      if (index < TOTAL_SEATS) newSeats[index] = student;
    });
    setSeats(newSeats);
    setThirdSeats(Array(5).fill(null)); // Reset 3-seat rows
  }, [resetLayoutAndGetAllStudents]);

  const handleShuffle = useCallback(() => {
    const students = resetLayoutAndGetAllStudents();
    
    // Fisher-Yates shuffle algorithm
    for (let i = students.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [students[i], students[j]] = [students[j], students[i]];
    }
    
    const newSeats = Array(TOTAL_SEATS).fill(null);
    students.forEach((student, index) => {
        if (index < TOTAL_SEATS) newSeats[index] = student;
    });
    setSeats(newSeats);
    setThirdSeats(Array(5).fill(null)); // Reset 3-seat rows
  }, [resetLayoutAndGetAllStudents]);
  
  const handleDragStart = (type: 'main' | 'third', index: number) => {
    setDraggedItem({ type, index });
  };
  
  const handleDragOver = (e: DragEvent<HTMLDivElement>, type: 'main' | 'third' | 'spacer', index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!draggedItem) return;
    setDropTarget({ type, index });
  };

  const handleDrop = (type: 'main' | 'third' | 'spacer', index: number) => {
    if (!draggedItem) return;

    const newSeats = [...seats];
    const newThirdSeats = [...thirdSeats];

    const getStudent = (source: { type: 'main' | 'third'; index: number }): Student | null => {
        return source.type === 'main' ? newSeats[source.index] : newThirdSeats[source.index];
    };

    const setStudent = (location: { type: 'main' | 'third' | 'spacer'; index: number }, student: Student | null) => {
        if (location.type === 'main') {
            newSeats[location.index] = student;
        } else {
            newThirdSeats[location.index] = student;
        }
    };

    const draggedStudent = getStudent(draggedItem);

    if (draggedItem.type === type && draggedItem.index === index) {
      // Dropped on itself, do nothing
    } else if (type === 'spacer') {
        if (newThirdSeats[index] !== null) return; // Already a third seat there
        setStudent({ type: 'spacer', index }, draggedStudent);
        setStudent(draggedItem, null);
    } else {
        const targetLocation = { type, index };
        const studentAtTarget = getStudent(targetLocation as { type: 'main' | 'third'; index: number });

        setStudent(targetLocation, draggedStudent);
        setStudent(draggedItem, studentAtTarget);
    }
    
    setSeats(newSeats);
    setThirdSeats(newThirdSeats);
    setDraggedItem(null);
    setDropTarget(null);
  };
  
  const handleDragEnd = () => {
    setDraggedItem(null);
    setDropTarget(null);
  };
  
  const handleDragLeave = () => {
    setDropTarget(null);
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800" dir="rtl">
      <header className="bg-white shadow-md p-4">
        <h1 className="text-3xl font-bold text-center text-blue-700">مُنظم مقاعد الفصل</h1>
      </header>
      
      <main className="flex flex-col lg:flex-row p-4 md:p-8 gap-8">
        <aside className="lg:w-1/3 xl:w-1/4 bg-white p-6 rounded-xl shadow-lg">
          <h2 className="text-2xl font-bold mb-6 border-b-2 pb-2 border-gray-200">لوحة التحكم</h2>
          
          <div className="space-y-6">
            <div>
              <label htmlFor="single-student" className="block text-sm font-medium text-gray-700 mb-1">إضافة طالب</label>
              <div className="flex gap-2">
                <input
                  id="single-student"
                  type="text"
                  value={singleStudentName}
                  onChange={(e) => setSingleStudentName(e.target.value)}
                  placeholder="أدخل اسم الطالب..."
                  className="flex-grow block w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
                <button onClick={handleAddSingleStudent} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors flex items-center gap-2">
                  <UserPlusIcon className="w-5 h-5" />
                  <span>إضافة</span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="bulk-students" className="block text-sm font-medium text-gray-700 mb-1">إضافة قائمة طلاب</label>
              <textarea
                id="bulk-students"
                rows={5}
                value={bulkStudentNames}
                onChange={(e) => setBulkStudentNames(e.target.value)}
                placeholder="أدخل قائمة الأسماء (كل اسم في سطر)..."
                className="block w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
              <button onClick={handleAddBulkStudents} className="mt-2 w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors flex items-center justify-center gap-2">
                <UserGroupIcon className="w-5 h-5" />
                <span>إضافة القائمة</span>
              </button>
            </div>
            
            <div className="pt-4 border-t">
              <h3 className="text-lg font-semibold mb-3">أدوات الترتيب</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button onClick={handleSortAlphabetical} className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors flex items-center justify-center gap-2">
                  <SortAlphaDownIcon className="w-5 h-5"/>
                  <span>ترتيب أبجدي</span>
                </button>
                <button onClick={handleShuffle} className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 transition-colors flex items-center justify-center gap-2">
                  <ShuffleIcon className="w-5 h-5"/>
                  <span>ترتيب عشوائي</span>
                </button>
              </div>
            </div>
          </div>
        </aside>

        <section className="flex-grow bg-white p-6 rounded-xl shadow-lg" onDragEnd={handleDragEnd}>
          <div className="bg-gray-200 text-gray-700 text-center py-2 mb-6 rounded-md font-bold shadow-inner">
            السبورة
          </div>
          <div className="grid grid-cols-9 gap-x-2 gap-y-4">
            {[...Array(5)].map((_, row) => {
              const mainIndices = {
                  g0s1: row * 2,
                  g0s2: row * 2 + 1,
                  g1s1: 10 + row * 2,
                  g1s2: 10 + row * 2 + 1,
                  g2s1: 20 + row * 2,
                  g2s2: 20 + row * 2 + 1,
              };

              return (
                <React.Fragment key={row}>
                  {/* Group 0 */}
                  <div style={{ gridColumn: 1, gridRow: row + 1 }}>
                    <Seat 
                        student={seats[mainIndices.g0s1]}
                        seatNumber={mainIndices.g0s1 + 1}
                        onDragStart={() => handleDragStart('main', mainIndices.g0s1)}
                        onDrop={() => handleDrop('main', mainIndices.g0s1)}
                        onDragOver={(e) => handleDragOver(e, 'main', mainIndices.g0s1)}
                        onDragLeave={handleDragLeave}
                        isBeingDraggedOver={dropTarget?.type === 'main' && dropTarget?.index === mainIndices.g0s1}
                    />
                  </div>
                  <div style={{ gridColumn: 2, gridRow: row + 1 }}>
                     <Seat 
                        student={seats[mainIndices.g0s2]}
                        seatNumber={mainIndices.g0s2 + 1}
                        onDragStart={() => handleDragStart('main', mainIndices.g0s2)}
                        onDrop={() => handleDrop('main', mainIndices.g0s2)}
                        onDragOver={(e) => handleDragOver(e, 'main', mainIndices.g0s2)}
                        onDragLeave={handleDragLeave}
                        isBeingDraggedOver={dropTarget?.type === 'main' && dropTarget?.index === mainIndices.g0s2}
                    />
                  </div>

                  {/* Spacer */}
                  <div style={{ gridColumn: 3, gridRow: row + 1 }} className="flex items-center justify-center"></div>

                  {/* Group 1 */}
                  <div style={{ gridColumn: '4 / span 3', gridRow: row + 1 }} className="flex justify-center items-center w-full gap-x-2">
                      <div className="flex-1">
                          <Seat 
                              student={seats[mainIndices.g1s1]}
                              seatNumber={mainIndices.g1s1 + 1}
                              onDragStart={() => handleDragStart('main', mainIndices.g1s1)}
                              onDrop={() => handleDrop('main', mainIndices.g1s1)}
                              onDragOver={(e) => handleDragOver(e, 'main', mainIndices.g1s1)}
                              onDragLeave={handleDragLeave}
                              isBeingDraggedOver={dropTarget?.type === 'main' && dropTarget?.index === mainIndices.g1s1}
                          />
                      </div>
                      <div className="flex-1">
                          {thirdSeats[row] ? (
                              <Seat 
                                  student={thirdSeats[row]}
                                  seatNumber={TOTAL_SEATS + row + 1}
                                  onDragStart={() => handleDragStart('third', row)}
                                  onDrop={() => handleDrop('third', row)}
                                  onDragOver={(e) => handleDragOver(e, 'third', row)}
                                  onDragLeave={handleDragLeave}
                                  isBeingDraggedOver={dropTarget?.type === 'third' && dropTarget?.index === row}
                              />
                          ) : (
                              <SpacerDropZone 
                                  onDrop={() => handleDrop('spacer', row)}
                                  onDragOver={(e) => handleDragOver(e, 'spacer', row)}
                                  onDragLeave={handleDragLeave}
                                  isBeingDraggedOver={dropTarget?.type === 'spacer' && dropTarget?.index === row}
                              />
                          )}
                      </div>
                      <div className="flex-1">
                         <Seat 
                              student={seats[mainIndices.g1s2]}
                              seatNumber={mainIndices.g1s2 + 1}
                              onDragStart={() => handleDragStart('main', mainIndices.g1s2)}
                              onDrop={() => handleDrop('main', mainIndices.g1s2)}
                              onDragOver={(e) => handleDragOver(e, 'main', mainIndices.g1s2)}
                              onDragLeave={handleDragLeave}
                              isBeingDraggedOver={dropTarget?.type === 'main' && dropTarget?.index === mainIndices.g1s2}
                          />
                      </div>
                  </div>

                  {/* Spacer */}
                  <div style={{ gridColumn: 7, gridRow: row + 1 }}></div>

                  {/* Group 2 */}
                  <div style={{ gridColumn: 8, gridRow: row + 1 }}>
                     <Seat 
                          student={seats[mainIndices.g2s1]}
                          seatNumber={mainIndices.g2s1 + 1}
                          onDragStart={() => handleDragStart('main', mainIndices.g2s1)}
                          onDrop={() => handleDrop('main', mainIndices.g2s1)}
                          onDragOver={(e) => handleDragOver(e, 'main', mainIndices.g2s1)}
                          onDragLeave={handleDragLeave}
                          isBeingDraggedOver={dropTarget?.type === 'main' && dropTarget?.index === mainIndices.g2s1}
                      />
                  </div>
                  <div style={{ gridColumn: 9, gridRow: row + 1 }}>
                      <Seat 
                          student={seats[mainIndices.g2s2]}
                          seatNumber={mainIndices.g2s2 + 1}
                          onDragStart={() => handleDragStart('main', mainIndices.g2s2)}
                          onDrop={() => handleDrop('main', mainIndices.g2s2)}
                          onDragOver={(e) => handleDragOver(e, 'main', mainIndices.g2s2)}
                          onDragLeave={handleDragLeave}
                          isBeingDraggedOver={dropTarget?.type === 'main' && dropTarget?.index === mainIndices.g2s2}
                      />
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;
